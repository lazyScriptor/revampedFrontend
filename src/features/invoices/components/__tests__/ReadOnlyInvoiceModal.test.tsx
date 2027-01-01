import { TONE } from "@/app/tones";
import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "@/app/theme";
import i18n from "@/i18n";
import en from "@/i18n/locales/en.json";
import si from "@/i18n/locales/si.json";
import { useAuthStore } from "@/stores/useAuthStore";
import { usePosCartStore } from "@/features/invoices/store/posCartStore";

const state = vi.hoisted(() => ({
  get: vi.fn(),
  navigate: vi.fn(),
  activity: vi.fn(),
  rows: [] as any[],
}));

vi.mock("@/lib/api", () => ({ api: { get: state.get, post: vi.fn(async () => ({})), patch: vi.fn(async () => ({})) } }));
vi.mock("@/features/activity/api/activityApi", async (orig) => ({
  ...(await orig<typeof import("@/features/activity/api/activityApi")>()),
  fetchActivityList: state.activity,
  fetchActivitySettings: vi.fn(async () => {
    throw new Error("offline");
  }),
}));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => state.navigate, useSearch: () => ({}) }));
vi.mock("@/features/whatsapp/components/WhatsAppButton", () => ({ WhatsAppButton: () => null }));
vi.mock("@/components/auth/Can", () => ({ useCanPerform: () => true, Can: ({ children }: any) => children }));
vi.mock("@/features/plan/usePlan", async (original) => ({
  ...(await original<typeof import("@/features/plan/usePlan")>()),
  usePlanChecker: () => () => true }));
vi.mock("@/features/customers/hooks/useCustomerHooks", () => ({
  useCustomerDetails: () => ({ data: null }),
  useCustomerInvoices: () => ({ data: { invoices: state.rows, stats: { total: 1, active: 1, completed: 0 } }, isLoading: false }),
  useCreateCustomer: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateCustomer: () => ({ mutate: vi.fn(), isPending: false }),
  useParentCustomerOptions: () => ({ data: [], isLoading: false }),
}));
vi.mock("@/features/phone-assistant/hooks/usePhoneContacts", () => ({
  usePhoneContactSearch: () => ({ data: [], isLoading: false }),
  useUsePhoneContact: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

import { ReadOnlyInvoiceModal } from "../ReadOnlyInvoiceModal";
import { PosCustomerPanel } from "../PosCustomerPanel";
import { priceParts } from "../billWindow/model";
import { useBillPrintStore } from "../../billPrint/useBillPrint";

const staff = (first: string) => ({ user_id: 1, first_name: first, last_name: "" });
const moment = (day: string, time: string) => `${day}T${time}:00+05:30`;

// One drill line of 3 (due 22 Oct) returned in two goes, one broken, one still out.
const line = {
  line_id: 1,
  equipment_id: 4,
  borrow_quantity: 3,
  good_returned_qty: 1,
  defective_returned_qty: 1,
  locked_base_price: "1200.00",
  locked_minimum_days: 1,
  locked_extra_daily_rate: "1000.00",
  line_total_amount: 9600,
  accrued_charge: 0,
  accrued_days: 0,
  line_status: "Active",
  track_overdue: true,
  borrow_date: "2026-10-20",
  expected_return_date: "2026-10-22",
  actual_return_date: "2026-10-23",
  Equipment: { equipment_name: "Hammer Drill", serial_number: "DRL-7" },
};

const bill = {
  invoice_id: 99,
  status: "Active",
  bill_kind: "rental",
  print_count: 2,
  issued_date: moment("2026-10-20", "08:30"),
  sub_total: 9600,
  transport_fee: 500,
  discount_amount: 600,
  discount_reason_key: "regular_customer",
  total_amount: 9500,
  id_card_status: 1,
  held_document_type: "nic",
  job_site: "Kaduwela house",
  customer_po: "PO-2291",
  issued_by: { user_id: 1, name: "Chintaka" },
  Customer: { customer_id: 1, first_name: "Kasun", last_name: "Perera", phone_number: "0771234567", nic_number: "199012345678", address_line1: "12 Temple Road" },
  InvoiceLines: [line],
  Payments: [
    { payment_id: 1, payment_amount: 3000, method: "Cash", is_advance: true, payment_date: moment("2026-10-20", "08:34"), entered_at: moment("2026-10-20", "08:34"), User: staff("Chintaka") },
    { payment_id: 2, payment_amount: 1000, method: "Card", payment_date: moment("2026-10-21", "09:00"), entered_at: moment("2026-10-21", "09:00"), User: staff("Saman") },
    { payment_id: 3, payment_amount: 6500, method: "Card", is_voided: true, voided_at: moment("2026-10-22", "17:11"), payment_date: moment("2026-10-22", "17:09"), entered_at: moment("2026-10-22", "17:09") },
    { payment_id: 4, payment_amount: -500, method: "Cash", payment_date: moment("2026-10-22", "18:00"), entered_at: moment("2026-10-23", "08:00"), User: staff("Shirley") },
    { payment_id: 5, payment_amount: 2000, method: "Transfer", payment_date: moment("2026-10-23", "12:00"), entered_at: moment("2026-10-23", "12:00"), User: staff("Shirley") },
  ],
  InvoiceTraces: [
    { trace_id: 3, event_action: "RETURN_PROCESSED", occurred_at: moment("2026-10-23", "11:30"), User: staff("Shirley"), state_payload: JSON.stringify({ lines_returned: [{ line_id: 1, good_qty: 0, defective_qty: 1 }] }) },
    { trace_id: 2, event_action: "RETURN_PROCESSED", occurred_at: moment("2026-10-21", "16:10"), User: staff("Saman"), state_payload: { lines_returned: [{ line_id: 1, good_qty: 1, defective_qty: 0 }] } },
    { trace_id: 1, event_action: "INVOICE_CREATED", occurred_at: moment("2026-10-20", "08:30"), User: staff("Chintaka") },
  ],
};

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });
const wrap = (ui: React.ReactElement) =>
  render(
    <QueryClientProvider client={client()}>
      <ThemeProvider theme={createAppTheme()}>{ui}</ThemeProvider>
    </QueryClientProvider>,
  );
const open = (invoice: any, props: Partial<React.ComponentProps<typeof ReadOnlyInvoiceModal>> = {}) =>
  wrap(<ReadOnlyInvoiceModal open onClose={vi.fn()} invoice={invoice} {...props} />);

beforeEach(async () => {
  await i18n.changeLanguage("en");
  state.get.mockReset().mockRejectedValue(new Error("offline"));
  state.navigate.mockReset();
  state.activity.mockReset().mockResolvedValue({ events: [] });
  state.rows = [];
  useAuthStore.setState({ isAuthenticated: true, user: { id: 1, username: "c", roles: [], permissions: [], plan: { tier: "pro", features: {}, limits: {} } } as any });
});

describe("the bill window", () => {
  it("shows who, where and what was given, and the number on the print button", () => {
    open(bill);
    expect(screen.getByTestId("bill-number").textContent).toBe("99");
    for (const text of ["Kasun Perera", "0771234567", "199012345678", "12 Temple Road", "Kaduwela house", "PO-2291", "DRL-7"]) {
      expect(screen.getAllByText(text).length).toBeGreaterThanOrEqual(1);
    }
    expect(screen.getByRole("dialog", { name: /99.*Kasun Perera/ })).toBeTruthy();
    expect(screen.getByTestId("big-action-count").textContent).toBe("2");
    expect(screen.getByTestId("bill-document").textContent).toContain("National ID card");
  });

  it("shows each handover with its time and person, broken ones, and what is still out", () => {
    open(bill);
    const steps = screen.getAllByTestId("handover").map((e) => e.textContent);
    expect(steps).toHaveLength(2);
    expect(steps[0]).toContain("Back · 1");
    expect(steps[0]).toContain("21 Oct 2026");
    expect(steps[0]).toContain("Received by: Saman");
    expect(steps[1]).toContain("Broken 1");
    expect(steps[1]).toContain("Received by: Shirley");
    expect(screen.getByTestId("still-out").textContent).toMatch(/Out · 1.*days late.*Due: 22 Oct 2026/);
  });

  it("shows only the day when the last handover was typed in later", () => {
    open({ ...bill, InvoiceLines: [{ ...line, actual_return_date: "2026-10-22" }] });
    const last = screen.getAllByTestId("handover")[1].textContent!;
    expect(last).toContain("22 Oct 2026 · Received");
    expect(last).toContain("Entered on 23 Oct 2026");
  });

  it("orders same-second handovers by record number and never calls the typing moment the handover day", () => {
    const typed = moment("2026-12-25", "10:00");
    const two = { ...line, borrow_quantity: 2, borrow_date: "2026-12-01", expected_return_date: "2026-12-05", actual_return_date: "2026-12-08" };
    const back = (trace_id: number, good: number, broken: number) => ({
      trace_id,
      event_action: "RETURN_PROCESSED",
      occurred_at: typed,
      state_payload: { lines_returned: [{ line_id: 1, good_qty: good, defective_qty: broken }] },
    });
    // the server sends newest first
    open({ ...bill, InvoiceLines: [two], InvoiceTraces: [back(12, 0, 1), back(11, 1, 0)] });
    const [first, last] = screen.getAllByTestId("handover").map((e) => e.textContent!);
    expect(first).toMatch(/^Back · 1Entered on 25 Dec 2026/);
    expect(last).toContain("Broken 1");
    expect(last).toContain("8 Dec 2026 · Entered on 25 Dec 2026");
    const history = screen.getAllByTestId("history-back").map((e) => e.textContent!);
    expect(history[0]).toMatch(/Hammer Drill · 1Entered on 25 Dec 2026/);
    expect(history[1]).toContain("Broken 1");
  });

  it("keeps the time of an earlier handover typed the day the machines went out", () => {
    const same = bill.InvoiceTraces.map((tr) => (tr.trace_id === 2 ? { ...tr, occurred_at: moment("2026-10-20", "16:10") } : tr));
    open({ ...bill, InvoiceTraces: same });
    expect(screen.getAllByTestId("handover")[0].textContent).toMatch(/20 Oct 2026, 4:10 pm/);
    expect(screen.getAllByTestId("handover")[0].textContent).not.toContain("Entered on");
  });

  it("attaches an activity event only to the row it surely means, else gives it its own bare row", async () => {
    useAuthStore.setState((s: any) => ({ user: { ...s.user, permissions: ["activity:view"] } }));
    const at = moment("2026-10-20", "08:34");
    const twin = { payment_id: 9, payment_amount: 2000, method: "Card", payment_date: at, entered_at: at };
    state.activity.mockResolvedValue({
      events: [
        { event_id: 1, type: "payment", occurred_at: at, amount: 2000, data: { method: "Card" } },
        {
          event_id: 2,
          type: "backdated_bill",
          occurred_at: moment("2026-11-30", "09:00"),
          sentence: { en: "Bill dated 20 day(s) back · Rs 3,300 · INV-99 · Kasun Perera · Admin User" },
          customer_name: "Kasun Perera",
          actor_name: "Admin User",
        },
        { event_id: 3, type: "payment", occurred_at: moment("2026-10-20", "09:00"), amount: 77, sentence: { en: "Payment Rs 77 · INV-99 · Cash" } },
      ],
    });
    open({ ...bill, Payments: [bill.Payments[0], twin] });
    await screen.findByText("Payment Rs 77 · Cash");
    const [advance, card] = screen.getAllByTestId("history-payment");
    expect(advance.textContent).not.toContain("Not checked");
    expect(card.textContent).toContain("+2,000");
    expect(card.textContent).toContain("Not checked");
    expect(card.textContent).not.toContain("Payment Rs");
    // the backdated bill belongs to the "given" row, so its sentence is dropped
    expect(screen.queryByText(/Bill dated/)).toBeNull();
    expect(screen.getByTestId("history-given").textContent).toContain("Not checked");
  });

  it("shows money the shop owes back in red and timeline dots in the outside amber", () => {
    open({ ...bill, total_amount: 1000 });
    const balance = screen.getByTestId("totals-balance");
    expect(balance.textContent).toBe("Give back4,500");
    expect(getComputedStyle(balance).color).toBe(TONE.bad);
  });

  it("lists every payment, strikes the cancelled one and does not count it", () => {
    open(bill);
    const rows = screen.getAllByTestId("bill-payment");
    expect(rows).toHaveLength(5);
    expect(rows.filter((r) => r.getAttribute("data-voided"))).toHaveLength(1);
    expect(rows[2].textContent).toContain("Cancelled");
    expect(rows[0].textContent).toMatch(/Cash · Advance\+3,000.*Received by: Chintaka/);
    expect(rows[3].textContent).toMatch(/Given back−500.*Given by: Shirley.*Entered on 23 Oct 2026/);
    // 3000 + 1000 - 500 + 2000; the cancelled 6500 is left out
    expect(screen.getByTestId("totals-paid").textContent).toContain("5,500");
    expect(screen.getByTestId("totals-balance").textContent).toBe("Owes4,000");
  });

  it("keeps each happening once in the history, with the activity check state", async () => {
    useAuthStore.setState((s: any) => ({ user: { ...s.user, permissions: ["activity:view"] } }));
    state.activity.mockResolvedValue({
      events: [{ event_id: 7, type: "return", occurred_at: moment("2026-10-21", "16:10"), data: { returned_qty: 1, damaged_qty: 0 }, sentence: { en: "Return by Saman" }, checked_at: "x", checked_by_name: "Boss" }],
    });
    open(bill);
    expect((await screen.findByTestId("history-checked")).textContent).toBe("Boss");
    expect(screen.getAllByTestId("history-back")).toHaveLength(2);
    expect(screen.queryByTestId("history-activity")).toBeNull();
    expect(screen.queryByText("Return by Saman")).toBeNull();
    expect(screen.getAllByTestId("history-given")).toHaveLength(1);
    expect(screen.getAllByTestId("history-payment")).toHaveLength(5);
    expect(screen.getAllByTestId("history-cancelled")).toHaveLength(1);
  });

  it("explains the price only when the parts add up to the stored amount", () => {
    // 3 drills for 2 days = (1200 + 1000) x 3 = 6600; 9600 has 3 more machine-days
    expect(priceParts(bill, line)?.more).toMatchObject({ kind: "late", units: 3, amount: 3000, days: false });
    open(bill);
    expect(screen.getByTestId("price-parts").textContent).toBe("(1,200 (1 day) + 1 × 1,000) × 3 = 6,600Late fee: 3 × 1,000 = 3,000");
  });

  it("works for daily, tiered, open-ended, running late and settled lines", () => {
    const l = (over: object) => ({ ...line, borrow_quantity: 1, good_returned_qty: 0, defective_returned_qty: 0, actual_return_date: null, line_total_amount: 0, locked_base_price: 1000, locked_extra_daily_rate: 1000, ...over });
    const daily = l({ line_total_amount: 2000 });
    expect(priceParts(bill, daily)).toMatchObject({ rent: 2000, more: null });
    const tiered = l({ locked_base_price: 4500, locked_extra_daily_rate: 500, locked_minimum_days: 5, expected_return_date: "2026-10-27", line_total_amount: 5500 });
    expect(priceParts(bill, tiered)).toMatchObject({ agreedExtra: 2, rent: 5500, more: null });
    const running = l({ line_total_amount: 2000, accrued_charge: 3000, accrued_days: 3 });
    expect(priceParts(bill, running)?.more).toEqual({ kind: "late", units: 3, days: true, perQty: 1, amount: 3000 });
    const openEnded = l({ track_overdue: false, expected_return_date: "2026-10-20", line_total_amount: 3000, line_status: "Returned", good_returned_qty: 1 });
    expect(priceParts(bill, openEnded)?.more).toMatchObject({ kind: "extra", units: 2, amount: 2000 });
    const settled = l({ line_total_amount: 3000, line_status: "Returned", good_returned_qty: 1, actual_return_date: "2026-10-23" });
    expect(priceParts(bill, settled)?.more).toMatchObject({ kind: "late", units: 1, days: true, amount: 1000 });
    // grace only changes how the server counts days, so the stored amount still decides
    expect(priceParts(bill, { ...openEnded, locked_day_grace_minutes: 120, line_total_amount: 2000 })?.more).toMatchObject({ units: 1 });
  });

  it("a machine back early: the unused days are shown as taken off", () => {
    const early = { ...line, borrow_quantity: 1, good_returned_qty: 1, defective_returned_qty: 0, borrow_date: "2026-12-31", expected_return_date: "2027-01-06", actual_return_date: "2027-01-02", line_status: "Returned", locked_base_price: 600, locked_minimum_days: 3, locked_extra_daily_rate: 150, line_total_amount: 600 };
    expect(priceParts(bill, early)?.more).toEqual({ kind: "early", units: 3, days: true, perQty: 1, amount: -450 });
    expect(priceParts(bill, { ...early, actual_return_date: null })).toBeNull();
  });

  it("shows only the amount when the price cannot be explained", () => {
    const odd = { ...line, line_total_amount: 9601 };
    expect(priceParts(bill, odd)).toBeNull();
    // extra money but nothing shows it was late
    expect(priceParts(bill, { ...line, actual_return_date: "2026-10-21" })).toBeNull();
    // less than the first price (a changed or discounted line)
    expect(priceParts(bill, { ...line, line_total_amount: 100 })).toBeNull();
    open({ ...bill, InvoiceLines: [odd] });
    expect(screen.queryByTestId("price-parts")).toBeNull();
    expect(screen.getByTestId("line-amount").textContent).toBe("9,601");
  });

  it("leaves no empty label when facts are missing", () => {
    open({
      invoice_id: 5,
      print_count: 0,
      status: "Completed",
      total_amount: 0,
      Customer: { first_name: "A", last_name: "B" },
      InvoiceLines: [],
      Payments: [],
    });
    expect(screen.queryAllByTestId("bill-fact")).toHaveLength(0);
    for (const id of ["bill-document", "bill-payment", "price-parts", "big-action-count", "totals-rent", "totals-transport", "totals-discount"]) {
      expect(screen.queryByTestId(id)).toBeNull();
    }
    for (const word of [/Job site/, /PO no/, /Given by/, /Payments/, /Machines/, /Address/]) expect(screen.queryByText(word)).toBeNull();
  });

  it("shows a sale-only bill with goods and no machines", () => {
    open({
      ...bill,
      bill_kind: "sale",
      status: "Completed",
      id_card_status: 0,
      held_document_type: null,
      sub_total: 0,
      sale_total: 1400,
      transport_fee: 100,
      discount_amount: 0,
      total_amount: 1500,
      InvoiceLines: [],
      InvoiceTraces: [],
      SaleLines: [{ sale_line_id: 1, line_kind: "item", description: "Cement bag", unit_label: "pcs", qty: 2, unit_price: 700, line_total: 1400 }],
    });
    expect(screen.queryByTestId("bill-machine")).toBeNull();
    expect(screen.getByTestId("sold-line").textContent).toContain("Cement bag");
    expect(screen.getByTestId("totals-items").textContent).toContain("1,400");
    expect(screen.queryByTestId("totals-rent")).toBeNull();
    expect(screen.getByTestId("totals-total").textContent).toContain("1,500");
  });

  it("loads the full bill when it is given only a list row", async () => {
    state.get.mockResolvedValue({ invoice: bill });
    open({ invoice_id: 99, status: "Active", Customer: bill.Customer, Payments: [] });
    expect(screen.getByTestId("bill-loading")).toBeTruthy();
    expect(screen.queryByTestId("bill-money")).toBeNull();
    expect(await screen.findByTestId("bill-money")).toBeTruthy();
    expect(screen.getAllByTestId("bill-payment")).toHaveLength(5);
    expect(state.get).toHaveBeenCalledWith("/invoices/99", expect.anything());
  });

  it("says so and offers to try again when the full bill cannot be loaded", async () => {
    open({ invoice_id: 99, status: "Active", Customer: bill.Customer });
    expect((await screen.findByRole("alert")).textContent).toContain("could not be loaded");
    expect(screen.getByRole("button", { name: /Print bill/ })).toHaveProperty("disabled", true);
    state.get.mockResolvedValue({ invoice: bill });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByTestId("bill-money")).toBeTruthy();
  });

  it("prints at once, with no window, and closes with the close button", () => {
    const onClose = vi.fn();
    open(bill, { onClose });
    fireEvent.click(screen.getByRole("button", { name: /Print bill/ }));
    expect(useBillPrintStore.getState().queue).toMatchObject([{ of: "99" }]);
    expect(screen.getByRole("button", { name: /Printing/ })).toHaveProperty("disabled", true);
    expect(screen.getAllByRole("dialog")).toHaveLength(1); // only the bill window itself
    useBillPrintStore.setState({ queue: [], printed: null });
    fireEvent.click(screen.getByRole("button", { name: "Close", hidden: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("speaks Sinhala when the app does", async () => {
    await i18n.changeLanguage("si");
    open(bill);
    expect(screen.getByRole("button", { name: /බිල මුද්‍රණය/ })).toBeTruthy();
    expect(screen.getByText("ගෙවීම්")).toBeTruthy();
    expect(screen.queryByText("Payments")).toBeNull();
  });

  it("has every key in both languages", () => {
    for (const pick of [(d: any) => d.invoices.billWindow, (d: any) => d.pictures]) {
      expect(Object.keys(pick(si)).sort()).toEqual(Object.keys(pick(en)).sort());
      expect(Object.values(pick(si)).every(Boolean)).toBe(true);
    }
  });

  it("opens from the new-bill customer column without touching the unfinished bill", async () => {
    state.get.mockResolvedValue({ invoice: bill });
    state.rows = [{ invoice_id: 99, status: "Active", total_amount: 9500, issued_date: bill.issued_date, InvoiceLines: [line], Payments: [] }];
    usePosCartStore.setState({ fees: { transport: 250, discount: 0, advance: 100 } } as any);
    const before = usePosCartStore.getState();
    const onSelect = vi.fn();
    const href = window.location.href;
    wrap(<PosCustomerPanel selectedCustomer={bill.Customer} onSelectCustomer={onSelect} />);
    fireEvent.click(screen.getByTestId("old-bill"));
    expect(await screen.findByTestId("bill-money")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(usePosCartStore.getState()).toBe(before);
    expect(onSelect).not.toHaveBeenCalled();
    expect(state.navigate).not.toHaveBeenCalled();
    expect(window.location.href).toBe(href);
  });
});
