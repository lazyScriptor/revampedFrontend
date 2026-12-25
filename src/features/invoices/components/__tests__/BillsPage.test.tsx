import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "@/app/theme";
import i18n from "@/i18n";
import { useAuthStore } from "@/stores/useAuthStore";

const vault = vi.fn();
const voidMutate = vi.fn();
const restore = vi.fn();
vi.mock("../../hooks/useInvoiceHooks", () => ({
  useAddPayment: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateFees: () => ({ mutate: vi.fn(), isPending: false }),
  useCompleteInvoice: () => ({ mutate: vi.fn(), isPending: false }),
  useReopenInvoice: () => ({ mutate: vi.fn(), isPending: false }),
  useToggleVault: () => ({ mutate: vault, isPending: false }),
  useInvoiceList: () => ({ data: { invoices: [], counts: { all: 0, active: 0, completed: 0 } } }),
  useInvoiceSearch: () => ({ data: [] }),
  prefetchInvoiceDetails: vi.fn(),
}));
vi.mock("@/features/activity/hooks/useActivityHooks", async (original) => ({
  ...(await original<any>()),
  useVoidPayment: () => ({ mutate: voidMutate, isPending: false }),
  useInvoiceActivity: () => ({ data: undefined }),
  useActivitySettings: () => ({ data: undefined }),
}));
vi.mock("@/features/activity/api/activityApi", async (original) => ({
  ...(await original<any>()),
  restoreInvoicePayment: (...args: unknown[]) => restore(...args),
}));
vi.mock("@/features/reviews/hooks/useInvoiceReviews", () => ({ useInvoiceReviews: () => ({ data: [], isLoading: false }) }));
vi.mock("@/features/reviews/components/ReviewComposer", () => ({ ReviewComposer: () => null }));
vi.mock("@/features/reviews/components/ReviewThread", () => ({ ReviewThread: () => null }));
vi.mock("@/features/whatsapp/components/WhatsAppButton", () => ({ WhatsAppButton: () => null }));
vi.mock("../ReceiptPrintDialog", () => ({ ReceiptPrintDialog: () => null }));
vi.mock("../InvoicePrintHistoryDialog", () => ({ InvoicePrintHistoryDialog: () => null }));
vi.mock("../DeleteInvoiceDialog", () => ({ DeleteInvoiceDialog: () => null }));

import { ManageFinancialPanel, ManageLedgerPanel } from "../ManageInvoiceViews";
import { BillStatusBoxes } from "../BillStatusBoxes";

const client = new QueryClient();
const wrap = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider client={client}>
      <ThemeProvider theme={createAppTheme()}>{ui}</ThemeProvider>
    </QueryClientProvider>,
  );

const invoice = (over: Record<string, unknown> = {}) => ({
  invoice_id: 9,
  status: "Active",
  issued_date: "2026-01-02T03:00:00Z",
  sub_total: 1000,
  total_amount: 1000,
  id_card_status: 1,
  held_document_type: "nic",
  Customer: { first_name: "Nimal", last_name: "Perera", phone_number: "0771234567" },
  InvoiceLines: [
    { line_id: 1, borrow_date: "2026-01-02", expected_return_date: "2026-01-02", track_overdue: false, borrow_quantity: 2, good_returned_qty: 0, defective_returned_qty: 0, line_status: "Active", locked_base_price: 500, locked_extra_daily_rate: 0, line_total_amount: 1000, Equipment: { equipment_name: "Drill" } },
  ],
  Payments: [{ payment_id: 1, payment_amount: 400, method: "Cash", payment_date: "2026-01-02T03:00:00Z" }],
  CancelledPayments: [{ payment_id: 2, payment_amount: 600, method: "Card", payment_date: "2026-01-02T04:00:00Z", is_voided: true, voided_at: "2026-01-02T05:00:00Z", voided_by_user_id: 3 }],
  InvoiceTraces: [{ trace_id: 1, event_action: "PAYMENT_CANCELLED", createdAt: "2026-01-02T05:00:00Z", state_payload: { payment_id: 2, reason_label_en: "Typed twice", reason_note: "by mistake" }, User: { first_name: "Sunil" } }],
  ...over,
});
const panel = (inv: any = invoice()) => <ManageFinancialPanel invoice={inv} showToast={vi.fn()} isCollapsed={false} onToggleCollapse={vi.fn()} />;

const signIn = (roles: string[], permissions: string[] = []) =>
  useAuthStore.setState({ isAuthenticated: true, user: { id: 1, username: "u", roles, permissions } as any });

beforeEach(() => {
  [vault, voidMutate, restore].forEach((f) => f.mockReset());
  void i18n.changeLanguage("en");
  signIn(["admin"]);
});

describe("the three boxes", () => {
  it("say each state in words, with what is owed and outside", () => {
    wrap(<BillStatusBoxes invoice={invoice()} size="big" />);
    expect(screen.getByTestId("status-money")).toHaveTextContent("To pay600");
    expect(screen.getByTestId("status-machines")).toHaveTextContent("Outside2");
    expect(screen.getByTestId("status-id")).toHaveTextContent("We have it");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("are the doors on the opened bill; the ID box asks first", () => {
    const takeBack = vi.fn();
    const money = vi.fn();
    wrap(<ManageLedgerPanel invoice={invoice()} onOpenReturn={takeBack} onOpenMoney={money} />);
    fireEvent.click(screen.getByTestId("status-money"));
    fireEvent.click(screen.getByTestId("status-machines"));
    expect(money).toHaveBeenCalled();
    expect(takeBack).toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("status-id"));
    expect(vault).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Yes, give back" }));
    expect(vault).toHaveBeenCalledWith(9);
  });
});

describe("a narrow row", () => {
  it("keeps only the number or a tick beside the picture, shortened from 10,000", () => {
    wrap(<BillStatusBoxes invoice={invoice({ sub_total: 12850, total_amount: 12850 })} size="small" />);
    expect(screen.getByTestId("narrow-money").textContent).toBe("12.4K");
    expect(screen.getByTestId("narrow-machines").textContent).toBe("2");
    expect(screen.getByTestId("narrow-id").textContent).toBe("");
    expect(screen.getByTestId("status-money").getAttribute("title")).toContain("12,450");
  });
});

describe("cancelled payments", () => {
  it("are shown with why and who, and are not added up", () => {
    wrap(panel());
    const [, cancelled] = screen.getAllByTestId("bill-payment");
    expect(cancelled).toHaveAttribute("data-voided", "true");
    expect(cancelled).toHaveTextContent("Sunil");
    expect(cancelled).toHaveTextContent("Typed twice");
    expect(screen.getByTestId("totals-paid")).toHaveTextContent("400");
  });

  it("cannot be cancelled or brought back without invoice:edit", () => {
    signIn(["cashier"], ["invoice:view"]);
    wrap(panel());
    expect(screen.queryByRole("button", { name: /Cancel this payment/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Undo/ })).toBeNull();
  });

  it("a finished bill offers neither", () => {
    wrap(panel(invoice({ status: "Completed" })));
    expect(screen.queryByRole("button", { name: /Cancel this payment/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Undo/ })).toBeNull();
  });

  it("undo sends the password; a wrong one is said, cleared and the window stays", async () => {
    restore.mockRejectedValueOnce(Object.assign(new Error("nope"), { code: "admin_password_wrong" })).mockResolvedValueOnce({});
    wrap(panel());
    fireEvent.click(screen.getByRole("button", { name: /Undo/ }));
    const dialog = screen.getByRole("dialog");
    const box = within(dialog).getByLabelText("Admin password", { selector: "input" }) as HTMLInputElement;
    expect(box).toHaveAttribute("type", "password");
    expect(box).toHaveAttribute("autocomplete", "off");
    fireEvent.click(within(dialog).getByRole("button", { name: "Show password" }));
    expect(box).toHaveAttribute("type", "text");

    fireEvent.change(box, { target: { value: "bad" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Undo" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Wrong password");
    expect(restore).toHaveBeenCalledWith(9, 2, "bad");
    expect(box.value).toBe("");

    fireEvent.change(box, { target: { value: "good" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    // the password is not kept in any query or saved change
    expect(JSON.stringify([client.getQueryCache().getAll().map((q) => q.queryKey), client.getMutationCache().getAll().map((m) => m.state.variables)])).not.toContain("good");
  });

  it("the cancel window shows the amount once, and its two buttons cannot be mixed up", async () => {
    await i18n.changeLanguage("si");
    wrap(panel());
    fireEvent.click(screen.getByRole("button", { name: /මේ ගෙවීම අවලංගු කරන්න/ }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByTestId("cancel-amount").textContent).toBe("+Rs. 400");
    expect(dialog.textContent).not.toContain("රු.");
    expect(within(dialog).getByRole("button", { name: "එපා" })).toBeEnabled();
    expect(within(dialog).getByRole("button", { name: "ගෙවීම අවලංගු කරන්න" })).toBeDisabled();
    fireEvent.click(within(dialog).getByTestId("reason-chips-void").querySelector(".MuiChip-root")!);
    fireEvent.click(within(dialog).getByRole("button", { name: "ගෙවීම අවලංගු කරන්න" }));
    expect(voidMutate).toHaveBeenCalledWith(expect.objectContaining({ invoiceId: 9, paymentId: 1 }), expect.any(Object));
  });

  it("every server code has its own words", async () => {
    const { paymentErrorText } = await import("../../lib/paymentErrors");
    const codes = ["admin_password_required", "admin_password_wrong", "admin_password_locked", "payment_already_cancelled", "payment_not_cancelled", "refund_depends_on_payment", "refund_exceeds_paid", "wallet_too_low", "invoice_completed", "payment_in_settlement"];
    for (const lang of ["en", "si"]) {
      await i18n.changeLanguage(lang);
      const words = codes.map((code) => paymentErrorText({ code, message: "server" }, (k) => i18n.t(k)));
      expect(new Set(words).size).toBe(codes.length);
      expect(words.filter((w) => w === "server" || w.startsWith("invoices."))).toEqual([]);
    }
    expect(paymentErrorText({ message: "server" }, (k) => i18n.t(k))).toBe("server");
  });
});
