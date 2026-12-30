import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "@/app/theme";
import "@/i18n";
import i18n from "@/i18n";
import { useAuthStore } from "@/stores/useAuthStore";
import { invoiceTotals } from "../../lib/invoiceTotals";
import { moneyState } from "../../lib/invoiceStatus";
import { buildMixedInvoicePayload } from "@/features/retail/pos/posPricing";
import { usePosCartStore } from "../../store/posCartStore";
import realBills from "./__fixtures__/realBills.json";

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
vi.mock("@/features/whatsapp/components/WhatsAppButton", () => ({
  WhatsAppButton: () => <button type="button" data-testid="mock-whatsapp">WhatsApp</button>,
}));

import { ManageFinancialPanel } from "../ManageFinancialPanel";
import { useBillPrintStore } from "../../billPrint/useBillPrint";
import { PosCheckoutPanel } from "../PosCheckoutPanel";
import type { CartItem } from "../PosLedgerPanel";

const wrap = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider theme={createAppTheme()}>{ui}</ThemeProvider>
    </QueryClientProvider>,
  );

const showToast = vi.fn();

const sampleCartItem: CartItem = {
  cart_id: "c-1",
  equipment_id: 1,
  equipment_name: "Rotary Hammer Drill",
  available_qty: 5,
  is_bulk_item: false,
  borrow_quantity: 2,
  borrow_date: "2026-12-18",
  expected_return_date: "2026-12-20",
  locked_base_price: 1500,
  locked_minimum_days: 1,
  locked_extra_daily_rate: 1500,
  pricing_mode: "daily",
  track_overdue: true,
};

beforeEach(() => {
  i18n.changeLanguage("en");
  [pay, fees, complete, reopen, vault, showToast].forEach((f) => f.mockReset());
  usePosCartStore.getState().resetAll();
  useAuthStore.setState({
    isAuthenticated: true,
    user: { id: 1, username: "kasun_cashier", permissions: ["activity:view", "activity:check"], roles: ["admin"] } as any,
  });
});

describe("Before/After Totals Proof on real MySQL bills", () => {
  const cases = [
    ["rental owing (NIC)", realBills.rentalOwingNic],
    ["mixed discounted + transport (Driving licence)", realBills.mixedDiscountedLicence],
    ["late fees (Passport)", realBills.lateFeesPassport],
    ["refund due (Nothing kept)", realBills.refundDueNoneKept],
    ["ready to complete (Legacy ID)", realBills.readyToCompleteLegacyId],
  ] as const;

  it.each(cases)("%s displays identical figures to invoiceTotals + moneyState", (_name, bill) => {
    const expectedTotals = invoiceTotals(bill);
    const activePaid = (bill.Payments || [])
      .filter((p: any) => !p.is_voided)
      .reduce((s: number, p: any) => s + Number(p.payment_amount || 0), 0);
    const expectedMoney = moneyState(expectedTotals.total, activePaid);

    wrap(
      <ManageFinancialPanel
        invoice={bill}
        showToast={showToast}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
      />,
    );

    const fmt = (n: number) => Number(n).toLocaleString("en-LK");
    const row = (id: string) => screen.getByTestId(id);
    const state = expectedMoney.state;
    expect(row("totals-balance")).toHaveAttribute("data-state", state);
    if (state !== "settled") expect(row("totals-balance")).toHaveTextContent(fmt(expectedMoney.amount));
    expect(row("totals-total")).toHaveTextContent(fmt(expectedTotals.total));
    expect(row("totals-paid")).toHaveTextContent(fmt(activePaid));
    if (expectedTotals.mixed) {
      expect(row("totals-rent")).toHaveTextContent(fmt(expectedTotals.rent));
      expect(row("totals-items")).toHaveTextContent(fmt(expectedTotals.items));
    } else {
      expect(row("totals-rent")).toHaveTextContent(fmt(expectedTotals.subTotal));
    }
    if (expectedTotals.lateFees > 0) expect(row("totals-late")).toHaveTextContent(fmt(expectedTotals.lateFees));
  });
});

describe("Kept document: picker, payload, 3D flip, and give back", () => {
  it("PosCheckoutPanel lets cashier choose NIC / Driving licence / Passport / Nothing kept and passes to payload", () => {
    const onDocChange = vi.fn();
    wrap(
      <PosCheckoutPanel
        cartItems={[sampleCartItem]}
        selectedCustomer={realBills.rentalOwingNic.Customer}
        fees={{ transport: 500, discount: 0, advance: 1000 }}
        setFees={vi.fn()}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        onConfirmDispatch={vi.fn()}
        isSubmitting={false}
        heldDocumentType="nic"
        onHeldDocumentTypeChange={onDocChange}
      />,
    );

    expect(screen.getByTestId("doc-tile-nic")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByTestId("doc-tile-driving_licence"));
    expect(onDocChange).toHaveBeenCalledWith("driving_licence");

    fireEvent.click(screen.getByTestId("doc-tile-passport"));
    expect(onDocChange).toHaveBeenCalledWith("passport");

    // tapping the chosen one again means nothing is kept
    fireEvent.click(screen.getByTestId("doc-tile-nic"));
    expect(onDocChange).toHaveBeenCalledWith(null);

    // Mixed payload carries held_document_type cleanly
    const mixedPayload = buildMixedInvoicePayload({
      customerId: 1,
      rentalItems: [sampleCartItem],
      saleLines: [],
      fees: { transport: 0, discount: 0, advance: 0 },
      paymentMethod: "Cash",
      heldDocumentType: "passport",
    });
    expect(mixedPayload.held_document_type).toBe("passport");
  });

  const panel = (bill: any) => <ManageFinancialPanel invoice={bill} showToast={showToast} isCollapsed={false} onToggleCollapse={vi.fn()} />;

  it("the kept document asks before it is given back", () => {
    wrap(panel(realBills.rentalOwingNic));
    const card = screen.getByTestId("held-document-card");
    expect(card).toHaveAttribute("data-state", "kept");
    expect(within(card).getByText("National ID card")).toBeInTheDocument();

    fireEvent.click(within(card).getByRole("switch", { name: "Give back" }));
    expect(vault).not.toHaveBeenCalled();
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Give the National ID card back to S.A. Jayantha?")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Yes, give back" }));
    expect(vault).toHaveBeenCalledWith(realBills.rentalOwingNic.invoice_id);
  });

  it("shows 'Type not recorded' on legacy bills (held_document_type null, id_card_status 1)", () => {
    wrap(panel(realBills.readyToCompleteLegacyId));
    const card = screen.getByTestId("held-document-card");
    expect(within(card).getByText("National ID card")).toBeInTheDocument();
    expect(card).toHaveTextContent("Type not recorded");
  });
});

describe("Collect vs Refund modes, finishing, payments, print count, and activity popup", () => {
  const panel = (bill: any) => <ManageFinancialPanel invoice={bill} showToast={showToast} isCollapsed={false} onToggleCollapse={vi.fn()} />;

  it("switches cleanly between Take (green) and Give back (red) with explicit labels", () => {
    wrap(panel(realBills.rentalOwingNic));

    const card = screen.getByTestId("collect-refund-card");
    expect(card).toHaveAttribute("data-mode", "collect");
    expect(screen.getByTestId("payment-confirm-btn")).toHaveTextContent("Take Rs. 0");

    // the ways of paying appear once there is an amount
    fireEvent.click(screen.getByRole("button", { name: "+500" }));
    expect(screen.getByRole("button", { name: "Cash" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Card" }));
    expect(screen.getByRole("button", { name: "Card" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByTestId("mode-btn-refund"));
    expect(card).toHaveAttribute("data-mode", "refund");
    expect(screen.getByTestId("payment-confirm-btn")).toHaveTextContent("Give back Rs. 0");
  });

  it("finishing asks about the kept document and passes release_id_card", () => {
    wrap(panel(realBills.readyToCompleteLegacyId));

    expect(screen.queryByTestId("finish-blocker")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("finish-btn"));
    const dialog = screen.getByRole("dialog");
    const back = within(dialog).getByRole("checkbox");
    expect(back).toBeChecked();
    fireEvent.click(back);
    fireEvent.click(within(dialog).getByRole("button", { name: "Complete invoice" }));
    expect(complete).toHaveBeenCalledWith(
      { id: realBills.readyToCompleteLegacyId.invoice_id, release_id_card: false },
      expect.any(Object),
    );
  });

  it("lists every payment", () => {
    const manyPaymentsBill = {
      ...realBills.rentalOwingNic,
      Payments: [
        { payment_id: 1, payment_amount: 500, method: "Cash", payment_date: "2026-12-15T09:00:00Z" },
        { payment_id: 2, payment_amount: 500, method: "Card", payment_date: "2026-12-16T09:00:00Z" },
        { payment_id: 3, payment_amount: 500, method: "Transfer", payment_date: "2026-12-17T09:00:00Z" },
        { payment_id: 4, payment_amount: 500, method: "Cash", payment_date: "2026-12-18T09:00:00Z" },
        { payment_id: 5, payment_amount: -200, method: "Cash", payment_date: "2026-12-19T09:00:00Z" },
      ],
    };
    wrap(panel(manyPaymentsBill));
    expect(screen.getAllByTestId("bill-payment")).toHaveLength(5);
  });

  it("shows visible Print bill button with Printed 2x badge and Bill Activity popup button beside WhatsApp", () => {
    const billWithActivity = {
      ...realBills.rentalOwingNic,
      activity_events: [
        {
          event_id: 701,
          type: "discount",
          sentence: { en: "Discount Rs 200 given by Kasun", si: "කසුන් විසින් රු. 200 වට්ටමක් දෙන ලදී" },
          occurred_at: "2026-12-18T10:00:00Z",
          checked_at: null,
          is_read: false,
        },
      ],
    };

    wrap(
      <ManageFinancialPanel
        invoice={billWithActivity}
        showToast={showToast}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
      />,
    );

    expect(screen.getByTestId("print-bill-btn")).toHaveTextContent("Print bill");
    expect(screen.getByTestId("mock-whatsapp")).toBeInTheDocument();
    expect(screen.queryByText("Discount Rs 200 given by Kasun")).not.toBeInTheDocument();

    // Bill history lives in the ⋯ menu, and ⋯ shows how many things are not checked yet.
    const more = screen.getByRole("button", { name: "More actions" });
    expect(more).toHaveTextContent("1");
    fireEvent.click(more);
    expect(screen.getByTestId("print-history-item")).toHaveTextContent("Print history2×");
    fireEvent.click(screen.getByTestId("bill-activity-item"));
    const dialog = screen.getByRole("dialog", { name: /Bill history/ });
    expect(within(dialog).getByText("Discount Rs 200 given by Kasun")).toBeInTheDocument();
  });

  it("shows the bill from the ⋯ menu without printing, and prints it from there", () => {
    wrap(panel(realBills.rentalOwingNic));
    fireEvent.click(screen.getByRole("button", { name: "More actions" }));
    fireEvent.click(screen.getByTestId("bill-preview-item"));
    const dialog = screen.getByRole("dialog", { name: /Bill preview/ });
    expect(within(dialog).getByTestId("bill-preview").textContent).toContain(`INV-${realBills.rentalOwingNic.invoice_id}`);
    expect(useBillPrintStore.getState().queue).toHaveLength(0);
    fireEvent.click(within(dialog).getByRole("button", { name: "Print bill" }));
    expect(useBillPrintStore.getState().queue.map((j) => j.of)).toEqual([String(realBills.rentalOwingNic.invoice_id)]);
    useBillPrintStore.setState({ queue: [], printed: null });
  });

  it("shows paid against total in EN and SI", async () => {
    for (const [lang, paidWord, totalWord] of [["en", "Paid", "Total"], ["si", i18n.getFixedT("si")("invoices.billWindow.paid"), i18n.getFixedT("si")("invoices.billWindow.total")]]) {
      await i18n.changeLanguage(lang);
      const { unmount } = wrap(panel(realBills.rentalOwingNic));
      expect(screen.getByTestId("totals-paid")).toHaveTextContent(`${paidWord}2,000`);
      expect(screen.getByTestId("totals-total")).toHaveTextContent(`${totalWord}6,500`);
      unmount();
    }
  });

  it("renders human-readable discount reason labels in EN and SI instead of raw keys", async () => {
    // Bill 5 has discount_reason_key = "regular_customer"
    const { unmount } = wrap(
      <ManageFinancialPanel
        invoice={realBills.readyToCompleteLegacyId}
        showToast={showToast}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
      />,
    );
    expect(screen.getByText(/Regular customer/)).toBeInTheDocument();
    expect(screen.queryByText(/regular_customer/)).not.toBeInTheDocument();
    unmount();

    // Bill 4 has discount_reason_key = "early_return"
    const r2 = wrap(
      <ManageFinancialPanel
        invoice={realBills.refundDueNoneKept}
        showToast={showToast}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
      />,
    );
    expect(within(screen.getByTestId("bill-money")).getByText(/Returned early/)).toBeInTheDocument();
    expect(screen.queryByText(/early_return/)).not.toBeInTheDocument();
    r2.unmount();

    // Sinhala labels
    await i18n.changeLanguage("si");
    wrap(
      <ManageFinancialPanel
        invoice={realBills.readyToCompleteLegacyId}
        showToast={showToast}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
      />,
    );
    expect(screen.getByText(/නිත්‍ය පාරිභෝගිකයා/)).toBeInTheDocument();
    expect(screen.queryByText(/regular_customer/)).not.toBeInTheDocument();
  });
});
