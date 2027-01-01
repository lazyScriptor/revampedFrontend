import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/useAuthStore";

const pay = vi.fn();
const fees = vi.fn();
const complete = vi.fn();
const reopen = vi.fn();
const vault = vi.fn();
vi.mock("../../hooks/useInvoiceHooks", () => ({
  useAddPayment: () => ({ mutate: pay, isPending: false }),
  useUpdateFees: () => ({ mutate: fees, isPending: false }),
  useCompleteInvoice: () => ({ mutate: complete, isPending: false }),
  useReopenInvoice: () => ({ mutate: reopen, isPending: false }),
  useToggleVault: () => ({ mutate: vault, isPending: false }),
}));
vi.mock("../InvoicePrintHistoryDialog", () => ({ InvoicePrintHistoryDialog: () => null }));
vi.mock("../DeleteInvoiceDialog", () => ({ DeleteInvoiceDialog: () => null }));
vi.mock("@/features/whatsapp/components/WhatsAppButton", () => ({ WhatsAppButton: () => null }));

import { ManageFinancialPanel } from "../ManageFinancialPanel";

const line = (over = {}) => ({ line_id: 1, borrow_quantity: 2, good_returned_qty: 2, defective_returned_qty: 0, ...over });
const invoice = (over: Record<string, unknown> = {}) => ({
  invoice_id: 42,
  status: "PendingPayment",
  sub_total: "10000",
  transport_fee: "0",
  discount_amount: "0",
  total_amount: "10000",
  id_card_status: 1,
  InvoiceLines: [line()],
  Payments: [{ payment_id: 1, payment_amount: "10000", method: "Cash", payment_date: "2026-10-20T05:00:00Z" }],
  ...over,
});
const showToast = vi.fn();
const renderPanel = (inv = invoice()) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ManageFinancialPanel invoice={inv} showToast={showToast} isCollapsed={false} onToggleCollapse={vi.fn()} />
    </QueryClientProvider>,
  );
const completeBtn = () => screen.getByTestId("finish-btn");
const balance = () => screen.getByTestId("totals-balance");

beforeEach(() => {
  [pay, fees, complete, reopen, vault, showToast].forEach((f) => f.mockReset());
  useAuthStore.setState({ user: { permissions: [], roles: ["admin"] } as any });
});

describe("ManageFinancialPanel", () => {
  it("INV-55: 2 days out at Rs 300/day is a Rs 600 subtotal and total, with no late fee", () => {
    renderPanel(
      invoice({
        status: "Active",
        sub_total: 600, // API: rental for the days so far
        billed_sub_total: 300,
        total_amount: 600,
        billed_total_amount: 300,
        accrued_charges: "300.00",
        accrued_rental: "300.00",
        InvoiceLines: [line({ good_returned_qty: 0, line_status: "Active", borrow_quantity: 1 })],
        Payments: [],
      }),
    );
    expect(screen.getByTestId("totals-rent")).toHaveTextContent("600");
    expect(screen.queryByTestId("totals-late")).not.toBeInTheDocument();
    expect(screen.getByTestId("totals-total")).toHaveTextContent("600");
  });

  it("days past a set due date show as a late fee", () => {
    renderPanel(invoice({ status: "Active", sub_total: 1000, total_amount: 1500, billed_total_amount: 1000, accrued_charges: 500, accrued_rental: 0, Payments: [] }));
    expect(screen.getByTestId("totals-late")).toHaveTextContent("500");
  });

  it("returned and settled → can be completed (with the ID card released)", () => {
    renderPanel();
    expect(screen.queryByTestId("finish-blocker")).not.toBeInTheDocument();
    expect(balance()).toHaveAttribute("data-state", "settled");
    expect(completeBtn()).toBeEnabled();
    fireEvent.click(completeBtn());
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("checkbox", { name: "Give the customer's ID card back" })).toBeChecked();
    fireEvent.click(within(dialog).getByRole("button", { name: "Complete invoice" }));
    expect(complete).toHaveBeenCalledWith({ id: 42, release_id_card: true }, expect.any(Object));
  });

  it("an advance still owed back blocks completion and pre-fills the refund", () => {
    renderPanel(invoice({ Payments: [{ payment_id: 1, payment_amount: "12000", method: "Cash" }] }));
    expect(balance()).toHaveAttribute("data-state", "refund");
    expect(balance()).toHaveTextContent("2,000");
    expect(screen.getByText("Refund Rs. 2,000 to the customer first")).toBeInTheDocument();
    expect(completeBtn()).toBeDisabled();
    expect(screen.getByTestId("mode-btn-refund")).toHaveAttribute("aria-pressed", "true"); // preselected
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    fireEvent.click(screen.getByText("Deposit refund"));
    fireEvent.click(screen.getByRole("button", { name: "Give back Rs. 2,000" }));
    expect(pay).toHaveBeenCalledWith(
      { id: 42, data: { amount: 2000, method: "Cash", is_refund: true, refund_reason: { key: "deposit_refund", note: "" } } },
      expect.any(Object),
    );
  });

  it("a balance owed blocks completion; collecting uses the chosen method", () => {
    renderPanel(invoice({ Payments: [{ payment_id: 1, payment_amount: "4000", method: "Cash" }] }));
    expect(screen.getByText("Collect Rs. 6,000 or give a discount first")).toBeInTheDocument();
    expect(completeBtn()).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: "Amount" }), { target: { value: "6000" } });
    fireEvent.click(screen.getByRole("button", { name: "Bank" }));
    fireEvent.click(screen.getByRole("button", { name: "Take Rs. 6,000" }));
    expect(pay).toHaveBeenCalledWith({ id: 42, data: { amount: 6000, method: "Transfer", is_refund: false } }, expect.any(Object));
  });

  it("items still out block completion", () => {
    renderPanel(invoice({ status: "Active", InvoiceLines: [line({ good_returned_qty: 1 })] }));
    expect(screen.getByText("1 item still out")).toBeInTheDocument();
    expect(completeBtn()).toBeDisabled();
  });

  it("the discount stays editable until completion and saves on its own", () => {
    renderPanel(invoice({ Payments: [{ payment_id: 1, payment_amount: "8000", method: "Cash" }] }));
    fireEvent.click(screen.getByRole("button", { name: "Edit Discount" }));
    const box = screen.getByRole("textbox", { name: "Discount" });
    fireEvent.change(box, { target: { value: "2000" } });
    expect(screen.getByRole("textbox", { name: "Discount" })).toBe(box); // keeps focus/identity while typing
    fireEvent.click(screen.getByText("Regular customer"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(fees).toHaveBeenCalledWith(
      { id: 42, data: { transport_fee: 0, discount_amount: 2000, discount_reason: { key: "regular_customer", note: "" } } },
      expect.any(Object),
    );
  });

  it("completed: read-only money, no payment box, can be reopened", () => {
    renderPanel(invoice({ status: "Completed" }));
    expect(screen.getByText("Invoice completed")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Amount" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Discount" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open again" }));
    expect(reopen).toHaveBeenCalledWith(42, expect.any(Object));
  });

  it("refund is unavailable when nothing was paid", () => {
    renderPanel(invoice({ Payments: [] }));
    expect(screen.getByTestId("mode-btn-refund")).toBeDisabled();
  });

  it("ignores voided payments", () => {
    renderPanel(invoice({ Payments: [{ payment_id: 1, payment_amount: "10000", method: "Cash" }, { payment_id: 2, payment_amount: "5000", method: "Cash", is_voided: true }] }));
    expect(balance()).toHaveAttribute("data-state", "settled");
  });

  describe("a printed bill on a plan with the print lock", () => {
    const setUser = (over: Record<string, unknown> = {}, lock: boolean | null = true) =>
      useAuthStore.setState({ user: { permissions: [], roles: ["admin"], plan: { tier: "Basic", features: lock === null ? {} : { "invoices.print_lock": lock } }, ...over } as any });
    const offers = () => {
      const cancel = !!screen.queryByRole("button", { name: /^cancel this payment/i });
      fireEvent.click(screen.getByRole("button", { name: "More actions" }));
      return { del: !!screen.queryByText("Delete invoice"), cancel, note: !!screen.queryByTestId("print-locked") };
    };
    const open = (print_count: number, money_locked = false) => renderPanel(invoice({ status: "Active", print_count, money_locked }));

    it("can't be deleted and its payments can't be cancelled, and it says so", () => {
      setUser();
      open(1);
      expect(offers()).toEqual({ del: false, cancel: false, note: true });
    });
    it("is locked by money too, printed or not", () => {
      setUser();
      open(0, true);
      expect(offers()).toEqual({ del: false, cancel: false, note: true });
    });
    it.each([
      ["not printed yet", 0, {}, true],
      ["rule off", 1, {}, false],
      ["rule unknown", 1, {}, null],
      ["GearGrid support", 1, { support: true }, true],
    ])("stays open: %s", (_name, prints, user, lock) => {
      setUser(user, lock as boolean | null);
      open(prints as number);
      expect(offers()).toEqual({ del: true, cancel: true, note: false });
    });
  });

  describe("amounts on a bill that is paid on or printed", () => {
    const line = { id: 1, kind: "discount", change: -200, before: 500, after: 300, reason: { key: "other", note: "typed wrong", label_en: "Other", label_si: "" }, at: "2027-01-01T05:00:00Z", by: "Thashila" };
    const user = (permissions: string[], roles: string[] = []) => useAuthStore.setState({ user: { permissions, roles } as any });
    const locked = (over = {}) => renderPanel(invoice({ status: "Active", discount_amount: "300", money_locked: true, fee_lines: [line], ...over }));
    const other = () => {
      fireEvent.click(screen.getByText("Other"));
      fireEvent.change(screen.getByRole("textbox", { name: /note/i }), { target: { value: "far site" } });
    };

    it("shows the first amount and each step, and saves a new step instead of a new amount", () => {
      locked();
      fireEvent.click(screen.getByTestId("fee-discount"));
      expect(screen.queryByTestId("fee-editor-discount")).not.toBeInTheDocument();
      expect(screen.getByTestId("fee-lines-discount")).toHaveTextContent(/First amount500.*typed wrong · Thashila.*−200/);
      fireEvent.click(screen.getByRole("button", { name: /Take off/ }));
      fireEvent.change(screen.getByLabelText("Discount", { selector: "input" }), { target: { value: "100" } });
      expect(screen.getByTestId("fee-line-after")).toHaveTextContent("300 → 200");
      expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
      other();
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      expect(fees).toHaveBeenCalledWith({ id: 42, data: { line: { kind: "discount", change: -100, reason: { key: "other", note: "far site" } } } }, expect.any(Object));
    });
    it("can't take off more than there is", () => {
      locked();
      fireEvent.click(screen.getByTestId("fee-discount"));
      fireEvent.click(screen.getByRole("button", { name: /Take off/ }));
      fireEvent.change(screen.getByLabelText("Discount", { selector: "input" }), { target: { value: "400" } });
      other();
      expect(screen.getByRole("alert")).toHaveTextContent("Only 300");
      expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    });
    it("a bill with no money on it is still typed over by someone who may edit bills", () => {
      user([], ["admin"]);
      locked({ money_locked: false, fee_lines: [] });
      fireEvent.click(screen.getByTestId("fee-discount"));
      expect(screen.getByTestId("fee-editor-discount")).toBeInTheDocument();
    });
    it("a cashier adds lines, and is never offered deleting, cancelling or reopening", () => {
      user(["invoice:field:edit_discount"]);
      locked({ money_locked: false, fee_lines: [] });
      expect(screen.getByTestId("fee-transport")).toBeDisabled();
      fireEvent.click(screen.getByTestId("fee-discount"));
      expect(screen.getByTestId("fee-line-editor-discount")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /^cancel this payment/i })).not.toBeInTheDocument();
    });
  });
});
