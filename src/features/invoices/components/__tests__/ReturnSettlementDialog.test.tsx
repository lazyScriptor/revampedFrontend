import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReturnSettlementDialog, calcDaysLate, calcLateFee } from "../ReturnSettlementDialog";

const mockMutate = vi.fn();
vi.mock("../../hooks/useInvoiceHooks", () => ({
  useProcessReturn: () => ({ mutate: mockMutate, isPending: false }),
}));

const mockInvoice = {
  invoice_id: 88,
  status: "Active",
  total_amount: "2000",
  Payments: [{ payment_amount: "500" }],
  InvoiceLines: [
    {
      line_id: 1,
      borrow_quantity: 4,
      good_returned_qty: 0,
      defective_returned_qty: 0,
      locked_extra_daily_rate: 1000,
      expected_return_date: "2026-10-10",
      Equipment: { equipment_name: "Angle Grinder" },
      line_status: "Active",
      track_overdue: false, // untracked → no late fees, keeps the maths simple in tests
    },
  ],
};

const renderDialog = (invoice = mockInvoice) =>
  render(<ReturnSettlementDialog open onClose={vi.fn()} invoice={invoice} showToast={vi.fn()} />);

const submitted = () => mockMutate.mock.calls[0][0].data;
const takeBack = () => screen.getByTestId("confirm-take-back");

describe("ReturnSettlementDialog (handover)", () => {
  beforeEach(() => mockMutate.mockClear());

  it("renders the title and each active line", () => {
    renderDialog();
    expect(screen.getByText(/Take back — INV-88/)).toBeInTheDocument();
    expect(screen.getByText(/Angle Grinder/i)).toBeInTheDocument();
  });

  it("submits everything as returned-in-good-condition by default, and never claims an ID was given back", () => {
    renderDialog();
    fireEvent.click(takeBack());
    const d = submitted();
    expect(mockMutate.mock.calls[0][0].id).toBe(88);
    expect(d.release_id_card).toBe(false);
    expect(d.lines_returned[0]).toMatchObject({ line_id: 1, good_qty: 4, defective_qty: 0 });
  });

  // A new bill marks the ID on the bill only; the customer's own flag stays off.
  const withId = (paid: string) => ({
    ...mockInvoice, id_card_status: 1, held_document_type: "nic",
    Customer: { customer_id: 1, first_name: "Nimal", is_id_retained_currently: false },
    Payments: [{ payment_amount: paid }],
  });

  it("shows the ID kept with the bill, and keeps it unless the cashier says it went back", () => {
    renderDialog(withId("2000") as any);
    expect(screen.getByTestId("take-back-id")).toHaveTextContent("ID card is still with us");
    fireEvent.click(takeBack());
    expect(submitted().release_id_card).toBe(false);
  });

  it("marks the ID as given back once the cashier turns it on", () => {
    renderDialog(withId("2000") as any);
    fireEvent.click(screen.getByRole("switch", { name: "Release ID" }));
    expect(screen.getByTestId("take-back-id")).toHaveTextContent("ID card given back");
    fireEvent.click(takeBack());
    expect(submitted().release_id_card).toBe(true);
  });

  it("keeps the ID while money is still owed: no switch, and a reason", () => {
    renderDialog(withId("500") as any);
    expect(screen.queryByRole("switch", { name: "Release ID" })).toBeNull();
    expect(screen.getByTestId("take-back-id")).toHaveTextContent("Give it back when everything is paid");
    fireEvent.click(takeBack());
    expect(submitted().release_id_card).toBe(false);
  });

  it("no ID kept: nothing about it is shown", () => {
    renderDialog({ ...withId("2000"), id_card_status: 0 } as any);
    expect(screen.queryByTestId("take-back-id")).toBeNull();
  });

  it("the damaged quantity can be TYPED (cleared and retyped), not just stepped", async () => {
    const user = userEvent.setup();
    renderDialog();
    const damaged = screen.getByRole("textbox", { name: "Broken" });
    await user.clear(damaged);
    await user.type(damaged, "3");
    fireEvent.click(takeBack());
    expect(submitted().lines_returned[0]).toMatchObject({ good_qty: 1, defective_qty: 3 });
  });

  it("good and broken can both be typed; together they are capped at what is out", async () => {
    const user = userEvent.setup();
    renderDialog();
    const returning = screen.getByRole("textbox", { name: "Good" });
    await user.clear(returning);
    await user.type(returning, "2");
    const damaged = screen.getByRole("textbox", { name: "Broken" });
    await user.clear(damaged);
    await user.type(damaged, "9"); // more than the 4 outside → 4, and nothing is left to be good
    fireEvent.click(takeBack());
    expect(submitted().lines_returned[0]).toMatchObject({ good_qty: 0, defective_qty: 4 });
  });

  it("cannot return more than is still out", async () => {
    const user = userEvent.setup();
    renderDialog();
    const returning = screen.getByRole("textbox", { name: "Good" });
    await user.clear(returning);
    await user.type(returning, "99");
    fireEvent.click(takeBack());
    const l = submitted().lines_returned[0];
    expect(l.good_qty + l.defective_qty).toBe(4);
  });

  it("the payment amount can be typed with decimals", async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.type(screen.getByLabelText(/Collect now/i), "1250.50");
    fireEvent.click(takeBack());
    expect(submitted().final_payment_amount).toBe(1250.5);
  });

  it("the payment is Cash by default and can be marked as a transfer (so the cash locker does not count it)", async () => {
    renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    fireEvent.click(screen.getByRole("button", { name: "Bank" }));
    fireEvent.click(takeBack());
    expect(submitted().payment_method).toBe("Transfer");
  });

  it("'Full balance' fills the amount still owed (invoice total − paid)", async () => {
    renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    fireEvent.click(takeBack());
    expect(submitted().final_payment_amount).toBe(1500); // 2000 − 500
    expect(submitted().payment_method).toBe("Cash");
  });

  it("confirm is disabled when nothing is returning and no payment is entered", async () => {
    const user = userEvent.setup();
    renderDialog();
    const returning = screen.getByRole("textbox", { name: "Good" });
    await user.clear(returning);
    await user.tab();
    expect(takeBack()).toBeDisabled();
  });
});

describe("late fee maths (mirrors the backend)", () => {
  const line: any = { track_overdue: true, expected_return: "2026-10-10", locked_extra_rate: 500, good_qty: 2, defective_qty: 1 };
  it("is 0 on or before the due date", () => {
    expect(calcDaysLate(line, "2026-10-10")).toBe(0);
    expect(calcDaysLate(line, "2026-10-09")).toBe(0);
  });
  it("days late × extra rate × units returned", () => {
    expect(calcDaysLate(line, "2026-10-13")).toBe(3);
    expect(calcLateFee(line, "2026-10-13")).toBe(3 * 500 * 3);
  });
  it("is 0 when late fees were waived", () => {
    expect(calcLateFee({ ...line, track_overdue: false }, "2026-10-20")).toBe(0);
  });
  it("counts elapsed hours: out 9:42 AM, back 29 hours later = 2 days = 1 extra day", () => {
    const out = new Date(2026, 9, 30, 9, 42).toISOString();
    const open: any = { track_overdue: false, open_ended: true, out_at: out, borrow_date: "2026-10-30", expected_return: "2026-10-30", min_days: 1, locked_extra_rate: 250, good_qty: 1, defective_qty: 0 };
    expect(calcDaysLate(open, "2026-10-31", new Date(2026, 9, 31, 15, 8))).toBe(1);
    expect(calcLateFee(open, "2026-10-31", new Date(2026, 9, 31, 15, 8))).toBe(250);
  });
  it("a line with no return date is charged for the days out beyond its price (out 2 days = 1 extra)", () => {
    const open: any = { track_overdue: false, open_ended: true, borrow_date: "2026-10-10", expected_return: "2026-10-10", min_days: 1, locked_extra_rate: 500, good_qty: 2, defective_qty: 0 };
    expect(calcDaysLate(open, "2026-10-10")).toBe(0);
    expect(calcDaysLate(open, "2026-10-11")).toBe(0);
    expect(calcDaysLate(open, "2026-10-12")).toBe(1);
    expect(calcLateFee(open, "2026-10-12")).toBe(1 * 500 * 2);
  });
});
