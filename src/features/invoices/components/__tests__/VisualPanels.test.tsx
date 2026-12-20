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
vi.mock("../ReceiptPrintDialog", () => ({ ReceiptPrintDialog: () => null }));
vi.mock("../InvoicePrintHistoryDialog", () => ({ InvoicePrintHistoryDialog: () => null }));
vi.mock("../DeleteInvoiceDialog", () => ({ DeleteInvoiceDialog: () => null }));
vi.mock("@/features/whatsapp/components/WhatsAppButton", () => ({
  WhatsAppButton: () => <button type="button" data-testid="mock-whatsapp">WhatsApp</button>,
}));

import { ManageFinancialPanel } from "../ManageFinancialPanel";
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

    const fmt = (n: number) => `Rs. ${Number(n).toLocaleString()}`;
    expect(screen.getByTestId("money-hero")).toHaveTextContent(fmt(expectedMoney.amount));

    const paper = screen.getByTestId("bill-paper-summary");
    expect(within(paper).getByText("Grand Total").parentElement).toHaveTextContent(fmt(expectedTotals.total));
    expect(within(paper).getByText("Total Paid").parentElement).toHaveTextContent(fmt(activePaid));
    if (expectedTotals.mixed) {
      expect(within(paper).getByText("Rent").parentElement).toHaveTextContent(fmt(expectedTotals.rent));
      expect(within(paper).getByText("Items").parentElement).toHaveTextContent(fmt(expectedTotals.items));
    } else {
      expect(within(paper).getByText("Subtotal").parentElement).toHaveTextContent(fmt(expectedTotals.subTotal));
    }
    if (expectedTotals.lateFees > 0) {
      expect(within(paper).getByText(/Late Fees/i).parentElement).toHaveTextContent(fmt(expectedTotals.lateFees));
    }
  });
});

describe("Kept document: picker, payload, 3D flip, and give back", () => {
  it("PosCheckoutPanel lets cashier choose NIC / Driving licence / Passport / Nothing kept and passes to payload", () => {
    const onDocChange = vi.fn();
    const { rerender } = wrap(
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

    expect(screen.getByTestId("doc-tile-nic")).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByTestId("doc-tile-driving_licence"));
    expect(onDocChange).toHaveBeenCalledWith("driving_licence");

    fireEvent.click(screen.getByTestId("doc-tile-passport"));
    expect(onDocChange).toHaveBeenCalledWith("passport");

    fireEvent.click(screen.getByTestId("doc-tile-none"));
    expect(onDocChange).toHaveBeenCalledWith(null);

    // Preview card reflects "nothing kept"
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <ThemeProvider theme={createAppTheme()}>
          <PosCheckoutPanel
            cartItems={[sampleCartItem]}
            selectedCustomer={realBills.rentalOwingNic.Customer}
            fees={{ transport: 500, discount: 0, advance: 1000 }}
            setFees={vi.fn()}
            isCollapsed={false}
            onToggleCollapse={vi.fn()}
            onConfirmDispatch={vi.fn()}
            isSubmitting={false}
            heldDocumentType={null}
            onHeldDocumentTypeChange={onDocChange}
          />
        </ThemeProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByTestId("held-document-card")).toHaveAttribute("data-state", "none");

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

  it("ManageFinancialPanel card flips front/back, shows legacy note, and confirms Give back", () => {
    wrap(
      <ManageFinancialPanel
        invoice={realBills.rentalOwingNic}
        showToast={showToast}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
      />,
    );

    const card = screen.getByTestId("held-document-card");
    expect(card).toHaveAttribute("data-state", "kept");
    expect(card).toHaveAttribute("data-flipped", "false");
    expect(within(card).getByText("National ID card")).toBeInTheDocument();
    expect(within(card).getByText("S.A. Jayantha")).toBeInTheDocument();

    // Tap to flip to back face
    fireEvent.click(screen.getByTestId("held-document-flip-trigger"));
    expect(card).toHaveAttribute("data-flipped", "true");
    expect(within(card).getByText("Kept by the shop")).toBeInTheDocument();

    // Tap Give back -> confirmation dialog with document & customer name
    fireEvent.click(screen.getByTestId("doc-give-back-btn"));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Give the National ID card back to S.A. Jayantha?")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Yes, give back" }));
    expect(vault).toHaveBeenCalledWith(realBills.rentalOwingNic.invoice_id);
  });

  it("shows 'Type not recorded' on legacy bills (held_document_type null, id_card_status 1)", () => {
    wrap(
      <ManageFinancialPanel
        invoice={realBills.readyToCompleteLegacyId}
        showToast={showToast}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
      />,
    );
    const card = screen.getByTestId("held-document-card");
    expect(within(card).getByText("National ID card")).toBeInTheDocument();
    expect(within(card).getByText("Type not recorded")).toBeInTheDocument();
  });
});

describe("Collect vs Refund modes, checklist, inline ledger, print count, and activity popup", () => {
  it("switches cleanly between Collect (green) and Refund (red) with explicit labels", () => {
    wrap(
      <ManageFinancialPanel
        invoice={realBills.rentalOwingNic}
        showToast={showToast}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
      />,
    );

    const card = screen.getByTestId("collect-refund-card");
    expect(card).toHaveAttribute("data-mode", "collect");
    expect(screen.getByTestId("payment-confirm-btn")).toHaveTextContent("Take Rs. 0");

    // Method tiles are icon+label radios
    expect(screen.getByTestId("payment-method-Cash")).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByTestId("payment-method-Card"));
    expect(screen.getByTestId("payment-method-Card")).toHaveAttribute("aria-checked", "true");

    // Switch to refund mode
    fireEvent.click(screen.getByTestId("mode-btn-refund"));
    expect(card).toHaveAttribute("data-mode", "refund");
    expect(screen.getByTestId("payment-confirm-btn")).toHaveTextContent("Give back Rs. 0");
  });

  it("Close the invoice checklist includes document handover checkbox and passes release_id_card", () => {
    wrap(
      <ManageFinancialPanel
        invoice={realBills.readyToCompleteLegacyId}
        showToast={showToast}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
      />,
    );

    expect(screen.getByTestId("close-check-machines")).toHaveAttribute("data-ok", "true");
    expect(screen.getByTestId("close-check-money")).toHaveAttribute("data-ok", "true");
    const docCheck = screen.getByTestId("close-check-doc");
    const handedOver = within(docCheck).getByRole("checkbox", { name: "Handed over" });
    expect(handedOver).toBeChecked();

    // Uncheck Handed over -> confirm sends release_id_card: false
    fireEvent.click(handedOver);
    expect(handedOver).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Complete invoice" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Complete invoice" }));
    expect(complete).toHaveBeenCalledWith(
      { id: realBills.readyToCompleteLegacyId.invoice_id, release_id_card: false },
      expect.any(Object),
    );
  });

  it("renders inline transaction ledger inside the money card with latest 3 + Show all expansion", () => {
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

    wrap(
      <ManageFinancialPanel
        invoice={manyPaymentsBill}
        showToast={showToast}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
      />,
    );

    const paper = screen.getByTestId("bill-paper-summary");
    const ledger = within(paper).getByTestId("inline-money-ledger");
    expect(within(ledger).getAllByTestId(/^ledger-entry-/)).toHaveLength(3);

    fireEvent.click(within(ledger).getByTestId("ledger-toggle-all"));
    expect(within(ledger).getAllByTestId(/^ledger-entry-/)).toHaveLength(5);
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
    expect(screen.getByTestId("print-count-btn")).toHaveTextContent("Printed 2×");
    expect(screen.getByTestId("mock-whatsapp")).toBeInTheDocument();

    // Bill activity is no longer inline; it opens from the button beside WhatsApp
    expect(screen.queryByText("Discount Rs 200 given by Kasun")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("bill-activity-btn"));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Discount Rs 200 given by Kasun")).toBeInTheDocument();
  });

  it("shows Paid vs Total progress bar label and ratio in EN and SI, with composition bar below", async () => {
    const { unmount } = wrap(
      <ManageFinancialPanel
        invoice={realBills.rentalOwingNic}
        showToast={showToast}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
      />,
    );

    expect(screen.getByTestId("paid-progress-label")).toHaveTextContent("Paid Rs. 2,000 of Rs. 6,500");
    expect(screen.getByTestId("paid-progress-bar")).toHaveAttribute("aria-valuenow", "31");
    expect(screen.getByTestId("bill-composition-bar")).toBeInTheDocument();
    unmount();

    await i18n.changeLanguage("si");
    wrap(
      <ManageFinancialPanel
        invoice={realBills.rentalOwingNic}
        showToast={showToast}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
      />,
    );
    expect(screen.getByTestId("paid-progress-label")).toHaveTextContent("ගෙවා ඇත Rs. 2,000 / Rs. 6,500");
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
    expect(within(screen.getByTestId("bill-paper-summary")).getByText(/Returned early/)).toBeInTheDocument();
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
