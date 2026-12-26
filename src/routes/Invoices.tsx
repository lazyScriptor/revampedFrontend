import { useState, useEffect, useMemo, useRef } from "react";
import { Box, ButtonBase, Snackbar, Alert, IconButton, Typography, useMediaQuery } from "@mui/material";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ColumnHeader, Icon } from "@/components/ui/pictures";
import { ModeTabs, PaneNav } from "@/features/invoices/components/newBill/Frame";
import { AfterGiveDialog, ClearCartDialog, ConfirmGiveDialog } from "@/features/invoices/components/newBill/dialogs";
import { dispatchStep } from "@/features/invoices/components/newBill/shared";
import { CustomerSettlementView } from "@/features/settlement/components/CustomerSettlementView";

import { PosCustomerPanel } from "@/features/invoices/components/PosCustomerPanel";
import {
  PosLedgerPanel,
  calculateLineMath,
} from "@/features/invoices/components/PosLedgerPanel";
import { PosCheckoutPanel } from "@/features/invoices/components/PosCheckoutPanel";
import {
  ManageSearchPanel,
  ManageLedgerPanel,
  ManageFinancialPanel,
} from "@/features/invoices/components/ManageInvoiceViews";
import { ReturnSettlementDialog } from "@/features/invoices/components/ReturnSettlementDialog";
import { InvoiceReceipt } from "@/features/invoices/components/InvoiceReceipt";
import { useReceiptSettings } from "@/features/retail/receipts/useReceiptSettings";
import { ReceiptPrintDialog } from "@/features/invoices/components/ReceiptPrintDialog";
import { api } from "@/lib/api";
import { useInvoiceDetails, handlePrintInvoice } from "@/features/invoices/hooks/useInvoiceHooks";
import {
  usePosCartStore,
  selectRentalLines,
  selectRentalSubtotal,
  selectSaleLines,
  type SaleCartLine,
  selectSaleSubtotal,
  toRentalPayload,
} from "@/features/invoices/store/posCartStore";
import { POS_CATALOG_KEY } from "@/features/invoices/hooks/usePosEquipmentCatalog";
import { useRetailEnabled } from "@/features/retail/useRetailEnabled";
import { lowerStockLevels } from "@/features/retail/stock/useStockLevels";
import { invalidateCatalog } from "@/features/retail/catalog/useRetailCatalog";
import {
  parseSaleCheckoutError,
  postSaleInvoice,
  type PriceChangeItem,
} from "@/features/retail/api/pos.api";
import { buildMixedInvoicePayload, buildSaleInvoicePayload, round2 } from "@/features/retail/pos/posPricing";
import { useBillDiscountGate } from "@/features/retail/pos/useBillDiscountGate";
import { mixedCartTotals } from "@/features/invoices/lib/mixedBill";
import type { SaleSubmitParams } from "@/features/retail/pos/SaleCheckoutSection";
import { PriceChangedDialog } from "@/features/retail/pos/PriceChangedDialog";
import { LockWhileLoading } from "@/features/invoices/components/LockWhileLoading";

export default function InvoicesRoute() {
  const { t } = useTranslation();
  // Three columns from 960px; below that one column at a time.
  const isMobile = useMediaQuery("(max-width:959.95px)");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const search = useSearch({ strict: false }) as { mode?: "dispatch" | "manage" | "settle"; invoiceId?: number; invoice?: number | string; customer?: number };

  const [posMode, setPosMode] = useState<"dispatch" | "manage" | "settle">(
    search.mode === "manage" ? "manage" : search.mode === "settle" ? "settle" : "dispatch"
  );
  const [isTerminalOpen, setIsTerminalOpen] = useState(true);
  const [activeMobilePane, setActiveMobilePane] = useState(0);

  // Sync URL changes (e.g. sidebar nav while already on /invoices) → local state
  useEffect(() => {
    if (search.mode === "manage" && posMode !== "manage") setPosMode("manage");
    if (search.mode === "dispatch" && posMode !== "dispatch") setPosMode("dispatch");
    if (search.mode === "settle" && posMode !== "settle") setPosMode("settle");
  }, [search.mode]);

  const refreshInvoiceData = () => {
    queryClient.invalidateQueries({ queryKey: ["invoices"] });
    queryClient.invalidateQueries({ queryKey: ["invoice-search"] });
    queryClient.invalidateQueries({ queryKey: ["customer-invoices"] });
    queryClient.invalidateQueries({ queryKey: ["customers"] });
    queryClient.invalidateQueries({ queryKey: ["equipment"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard", "open-invoices"] });
    queryClient.invalidateQueries({ queryKey: POS_CATALOG_KEY });
  };

  const switchPosMode = (next: "dispatch" | "manage" | "settle") => {
    if (next === "manage") refreshInvoiceData();
    setPosMode(next);
    navigate({ to: "/invoices", search: { mode: next } as any, replace: true });
  };

  // ── Dispatch State ────────────────────────────────────────────────────────────
  // Cart state lives in a Zustand store (features/invoices/store/posCartStore.ts).
  const selectedCustomer = usePosCartStore((s) => s.selectedCustomer);
  const setSelectedCustomer = usePosCartStore((s) => s.setSelectedCustomer);
  const onBehalfOfCustomer = usePosCartStore((s) => s.onBehalfOfCustomer);
  const setOnBehalfOfCustomer = usePosCartStore((s) => s.setOnBehalfOfCustomer);
  const lines = usePosCartStore((s) => s.lines);
  // Rental lines without the internal `kind` tag, i.e. exactly the old CartItem[].
  const cartItems = useMemo(() => selectRentalLines(lines).map(toRentalPayload), [lines]);
  const saleLines = useMemo(() => selectSaleLines(lines), [lines]);
  const setCartItems = usePosCartStore((s) => s.setRentalLines);
  const fees = usePosCartStore((s) => s.fees);
  const setFees = usePosCartStore((s) => s.setFees);
  const retailEnabled = useRetailEnabled();
  // Optional bill date/time (local "YYYY-MM-DDTHH:mm"); null means the bill is dated now.
  const billDate = usePosCartStore((s) => s.billDate);
  const setBillDate = usePosCartStore((s) => s.setBillDate);
  const heldDocumentType = usePosCartStore((s) => s.heldDocumentType);
  const setHeldDocumentType = usePosCartStore((s) => s.setHeldDocumentType);
  const billDateIso = billDate ? new Date(billDate).toISOString() : null;
  const applyBillDateToLines = usePosCartStore((s) => s.applyBillDateToLines);
  const clearCart = usePosCartStore((s) => s.clearCart);
  const resetAll = usePosCartStore((s) => s.resetAll);
  // The cart used to be component state, so leaving the POS emptied it. Keep that.
  useEffect(() => () => usePosCartStore.getState().resetAll(), []);

  // ── Manage State ──────────────────────────────────────────────────────────────
  const [selectedManageInvoiceId, setSelectedManageInvoiceId] = useState<number | null>(null);
  const {
    data: activeInvoice,
    isPlaceholderData: isInvoicePreview,
    isFetching: isInvoiceFetching,
  } = useInvoiceDetails(selectedManageInvoiceId);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);

  // Deep-link from Dashboard Open Invoices or Phone Bill Details: ?mode=manage&invoice=123 or &invoiceId=123
  useEffect(() => {
    const rawId = search.invoice ?? search.invoiceId;
    const parsedId = typeof rawId === "number" ? rawId : Number(rawId);
    if (Number.isInteger(parsedId) && parsedId > 0) {
      setPosMode("manage");
      setSelectedManageInvoiceId(parsedId);
      navigate({ to: "/invoices", search: { mode: "manage" } as any, replace: true });
    }
  }, [search.invoice, search.invoiceId, navigate]);

  // ── UX State ──────────────────────────────────────────────────────────────────
  const [toast, setToast] = useState({
    open: false,
    message: "",
    severity: "error" as "error" | "success" | "warning",
  });
  const [isClearCartOpen, setIsClearCartOpen] = useState(false);
  const [isConfirmDispatchOpen, setIsConfirmDispatchOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [priceChanges, setPriceChanges] = useState<PriceChangeItem[] | null>(null);
  const receiptSettings = useReceiptSettings();
  const [pendingSaleParams, setPendingSaleParams] = useState<SaleSubmitParams | null>(null);
  // A mixed bill waiting for the cashier to confirm new prices; holds whether to print afterwards.
  const [pendingMixedPrint, setPendingMixedPrint] = useState<boolean | null>(null);
  const customerPrompt = usePosCartStore((s) => s.customerPrompt);

  // ── Thermal Bill Print States ──────────────────────────────────────────────────
  const [lastDispatchedInvoice, setLastDispatchedInvoice] = useState<any | null>(null);
  const [isPostDispatchOpen, setIsPostDispatchOpen] = useState(false);
  const [isEstimatePrintOpen, setIsEstimatePrintOpen] = useState(false);
  const [isDispatchPrintOpen, setIsDispatchPrintOpen] = useState(false);

  // ── Auto-navigation on mobile ─────────────────────────────────────────────────
  useEffect(() => {
    if (isMobile && posMode === "dispatch" && selectedCustomer) {
      setActiveMobilePane(1);
    }
  }, [selectedCustomer, isMobile, posMode]);

  useEffect(() => {
    if (isMobile && posMode === "manage" && selectedManageInvoiceId) {
      setActiveMobilePane(1);
    }
  }, [selectedManageInvoiceId, isMobile, posMode]);

  useEffect(() => {
    setActiveMobilePane(0);
  }, [posMode]);

  // A machine is waiting for a named customer: show the customer pane on phones.
  useEffect(() => {
    if (isMobile && posMode === "dispatch" && customerPrompt) setActiveMobilePane(0);
  }, [customerPrompt, isMobile, posMode]);

  // The grey Give button was pressed: go to the column that is missing something and shake it.
  const paneRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [nudge, setNudge] = useState<{ column: 0 | 1 | 2 } | null>(null);
  useEffect(() => {
    if (!nudge || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    paneRefs.current[nudge.column]?.animate?.(
      [{ transform: "none" }, { transform: "translateX(-7px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-3px)" }, { transform: "none" }],
      { duration: 500 },
    );
  }, [nudge]);
  const handleBlocked = (column: 0 | 1 | 2, message: string) => {
    if (isMobile) setActiveMobilePane(column);
    setNudge({ column });
    showToast(message, "warning");
  };

  // Lower the sold quantities here at once; the server's notice confirms them. The goods list
  // is only asked again when the sale may have added something to it.
  const afterOwnSale = (sold: SaleCartLine[]) => {
    lowerStockLevels(queryClient, sold);
    void queryClient.invalidateQueries({ queryKey: ["retail", "serials"] });
    void queryClient.invalidateQueries({ queryKey: ["retail", "product"] });
    void queryClient.invalidateQueries({ queryKey: ["retail", "finder", "supplier-items"] });
    if (sold.some((l) => l.line_kind === "unlisted")) invalidateCatalog(queryClient);
  };

  // ── Helpers ───────────────────────────────────────────────────────────────────
  const showToast = (message: string, severity: "error" | "success" | "warning" = "error") => {
    setToast({ open: true, message, severity });
  };

  // The lines of a bill as the receipt wants them, before the server's own copy comes back.
  const rentalLinesForReceipt = (items: typeof cartItems) =>
    items.map((item, idx) => {
      const math = calculateLineMath(item);
      return {
        line_id: idx + 1,
        equipment_id: item.equipment_id,
        Equipment: {
          equipment_name: item.equipment_name,
          is_bulk_item: item.is_bulk_item,
        },
        borrow_quantity: item.borrow_quantity,
        borrow_date: item.borrow_date,
        expected_return_date: item.expected_return_date,
        locked_base_price: item.locked_base_price,
        locked_minimum_days: item.locked_minimum_days,
        locked_extra_daily_rate: item.locked_extra_daily_rate,
        line_total_amount: math.lineCost,
        line_status: "Active",
      };
    });

  const executeDispatch = async (shouldAutoPrint = false) => {
    if (isMixedCart) return executeMixedDispatch(shouldAutoPrint);
    setIsSubmitting(true);
    try {
      const response = await api.post("/invoices", {
        customer_id: selectedCustomer.customer_id,
        borrowed_on_behalf_of_customer_id: onBehalfOfCustomer?.customer_id ?? null,
        items: cartItems,
        fees: fees,
        held_document_type: heldDocumentType,
        ...(fees.discount > 0 && fees.discount_reason ? { discount_reason: fees.discount_reason } : {}),
        ...(billDateIso ? { issued_date: billDateIso } : {}),
      });

      const backendInv = response.data?.data?.invoice || response.data?.invoice || {};
      
      // Hydrate with full details for printing
      const hydratedInvoice = {
        ...backendInv,
        invoice_id: backendInv.invoice_id || Math.floor(1000 + Math.random() * 9000),
        issued_date: backendInv.issued_date || billDateIso || backendInv.createdAt || new Date().toISOString(),
        total_amount: grandTotal,
        sub_total: subTotal,
        transport_fee: fees.transport,
        discount_amount: fees.discount,
        advance_paid: fees.advance,
        id_card_status: backendInv.id_card_status ?? (heldDocumentType ? 1 : 0),
        held_document_type: backendInv.held_document_type ?? heldDocumentType,
        status: "Active",
        Customer: selectedCustomer,
        OnBehalfOfCustomer: onBehalfOfCustomer,
        InvoiceLines: rentalLinesForReceipt(cartItems),
        Payments:
          fees.advance > 0
            ? [
                {
                  payment_amount: fees.advance,
                  method: (fees as any).advance_payment_method || "Cash",
                  payment_date: billDateIso || new Date().toISOString(),
                },
              ]
            : [],
      };

      refreshInvoiceData();
      setLastDispatchedInvoice(hydratedInvoice);
      setIsConfirmDispatchOpen(false);

      if (shouldAutoPrint) {
        setTimeout(() => {
          const cust = hydratedInvoice.Customer || selectedCustomer;
          const custName = cust?.company_name || `${cust?.first_name || ""} ${cust?.last_name || ""}`.trim() || "Walk-in Customer";
          const paid = hydratedInvoice.Payments?.reduce((s: number, p: any) => s + Number(p.payment_amount || 0), 0) || 0;
          handlePrintInvoice("pos-dispatch-silent-receipt", {
            invoiceId: hydratedInvoice.invoice_id,
            docNumber: `INV-${hydratedInvoice.invoice_id}`,
            docType: "DISPATCH",
            customerName: custName,
            customerPhone: cust?.phone_number,
            totalItems: cartItems.length,
            totalMachines: cartItems.reduce((acc, it) => acc + (it.borrow_quantity || 1), 0),
            subtotal: Number(hydratedInvoice.sub_total || 0),
            transportFee: Number(hydratedInvoice.transport_fee || 0),
            discountAmount: Number(hydratedInvoice.discount_amount || 0),
            grandTotal: Number(hydratedInvoice.total_amount || 0),
            totalPaid: paid,
            balanceDue: Math.max(0, Number(hydratedInvoice.total_amount || 0) - paid),
            billSnapshot: hydratedInvoice,
          });
        }, 350);
      }

      // Open post-dispatch dialog with summary & quick print
      setIsPostDispatchOpen(true);

      // Reset cart and customer selection
      resetAll();
    } catch (error: any) {
      showToast(error.response?.data?.message || t("pages.Invoices.failedToCreateInvoice"), "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const subTotal = useMemo(() => selectRentalSubtotal(lines), [lines]);
  const saleSubTotal = useMemo(() => selectSaleSubtotal(lines), [lines]);
  const isMixedCart = retailEnabled && cartItems.length > 0 && saleLines.length > 0;
  const activeItemCount = cartItems.length + saleLines.length;
  const grandTotal = isMixedCart
    ? mixedCartTotals(subTotal, saleSubTotal, fees).total
    : Math.max(0, subTotal + fees.transport - fees.discount);
  const balanceDue = Math.max(0, grandTotal - fees.advance);
  // The limit is measured on rent + goods, as the server does (transport is not discountable stock).
  const discountGate = useBillDiscountGate(Number(fees.discount) || 0, subTotal + saleSubTotal);

  const requestDispatch = async () => {
    if (isMixedCart && !(await discountGate.ensureApproved())) return;
    setIsConfirmDispatchOpen(true);
  };

  // ── Mixed bill (machines + goods): one POST, one transaction, one balance ───────────
  const executeMixedDispatch = async (shouldAutoPrint = false) => {
    const st = usePosCartStore.getState();
    const curRentals = selectRentalLines(st.lines).map(toRentalPayload);
    const curSales = selectSaleLines(st.lines);
    if (!st.selectedCustomer || curRentals.length === 0 || curSales.length === 0) return;

    const rentSub = selectRentalSubtotal(st.lines);
    const itemsSub = selectSaleSubtotal(st.lines);
    const totals = mixedCartTotals(rentSub, itemsSub, st.fees);
    const method = st.fees.advance_payment_method || "Cash";
    const issuedIso = st.billDate ? new Date(st.billDate).toISOString() : null;

    setIsSubmitting(true);
    try {
      const payload = buildMixedInvoicePayload({
        customerId: st.selectedCustomer.customer_id,
        onBehalfCustomerId: st.onBehalfOfCustomer?.customer_id ?? null,
        rentalItems: curRentals,
        saleLines: curSales,
        fees: st.fees,
        paymentMethod: method,
        jobSite: st.jobSite,
        customerPo: st.customerPo,
        issuedDateIso: issuedIso,
        billDiscountApprovalToken: st.billDiscountApprovalToken,
        heldDocumentType: st.heldDocumentType,
      });
      const serverInv = await postSaleInvoice(payload, st.idempotencyKey);

      const hydratedInvoice = {
        ...serverInv,
        invoice_id: serverInv?.invoice_id || Math.floor(1000 + Math.random() * 9000),
        bill_kind: "mixed",
        issued_date: serverInv?.issued_date || issuedIso || serverInv?.createdAt || new Date().toISOString(),
        sub_total: serverInv?.sub_total ?? round2(rentSub + itemsSub),
        sale_total: serverInv?.sale_total ?? itemsSub,
        total_amount: serverInv?.total_amount ?? totals.total,
        transport_fee: serverInv?.transport_fee ?? totals.transport,
        discount_amount: serverInv?.discount_amount ?? totals.discount,
        advance_paid: serverInv?.advance_paid ?? st.fees.advance,
        id_card_status: serverInv?.id_card_status ?? (st.heldDocumentType ? 1 : 0),
        held_document_type: serverInv?.held_document_type ?? st.heldDocumentType,
        job_site: serverInv?.job_site ?? (st.jobSite.trim() || null),
        customer_po: serverInv?.customer_po ?? (st.customerPo.trim() || null),
        status: serverInv?.status || "Active",
        Customer: serverInv?.Customer || st.selectedCustomer,
        OnBehalfOfCustomer: serverInv?.OnBehalfOfCustomer ?? st.onBehalfOfCustomer,
        InvoiceLines: serverInv?.InvoiceLines || rentalLinesForReceipt(curRentals),
        SaleLines:
          serverInv?.SaleLines ||
          serverInv?.sale_lines ||
          curSales.map((l, idx) => ({
            sale_line_id: idx + 1,
            product_id: l.product_id,
            line_kind: l.line_kind,
            description: l.description,
            unit_label: l.unit_label,
            unit_factor: l.unit_factor,
            qty: l.qty,
            base_qty: l.base_qty,
            unit_price: l.unit_price,
            line_discount: l.line_discount,
            line_total: l.line_total,
            serials: l.serials,
            status: "sold",
          })),
        Payments:
          serverInv?.Payments ||
          (st.fees.advance > 0
            ? [{ payment_amount: st.fees.advance, method, payment_date: issuedIso || new Date().toISOString() }]
            : []),
      };

      refreshInvoiceData();
      afterOwnSale(selectSaleLines(st.lines));
      queryClient.invalidateQueries({ queryKey: ["approvals", "desk"] });

      setPriceChanges(null);
      setPendingMixedPrint(null);
      setLastDispatchedInvoice(hydratedInvoice);
      setIsConfirmDispatchOpen(false);

      if (shouldAutoPrint) {
        setTimeout(() => {
          const cust = hydratedInvoice.Customer || st.selectedCustomer;
          const custName =
            cust?.company_name || `${cust?.first_name || ""} ${cust?.last_name || ""}`.trim() || "Walk-in Customer";
          const paid = hydratedInvoice.Payments?.reduce((sum: number, p: any) => sum + Number(p.payment_amount || 0), 0) || 0;
          handlePrintInvoice("pos-dispatch-silent-receipt", {
            invoiceId: hydratedInvoice.invoice_id,
            docNumber: `INV-${hydratedInvoice.invoice_id}`,
            docType: "DISPATCH",
            customerName: custName,
            customerPhone: cust?.phone_number,
            totalItems: curRentals.length + curSales.length,
            totalMachines: curRentals.reduce((acc, it) => acc + (it.borrow_quantity || 1), 0),
            subtotal: Number(hydratedInvoice.sub_total || 0),
            transportFee: Number(hydratedInvoice.transport_fee || 0),
            discountAmount: Number(hydratedInvoice.discount_amount || 0),
            grandTotal: Number(hydratedInvoice.total_amount || 0),
            totalPaid: paid,
            balanceDue: Math.max(0, Number(hydratedInvoice.total_amount || 0) - paid),
            billSnapshot: hydratedInvoice,
          });
        }, 350);
      }

      setIsPostDispatchOpen(true);
      resetAll();
    } catch (error: any) {
      // Nothing is lost on any failure: the rentals and the goods stay in the cart (resetAll only runs on success).
      const parsed = parseSaleCheckoutError(error);
      if (parsed.kind === "price_changed") {
        const enriched = parsed.changes.map((c) => {
          const hit = curSales.find((l) => l.product_id === c.product_id);
          return { ...c, description: c.description || hit?.description };
        });
        st.applyServerPriceChanges(enriched);
        setIsConfirmDispatchOpen(false);
        setPendingMixedPrint(shouldAutoPrint);
        setPriceChanges(enriched);
      } else if (parsed.kind === "out_of_stock") {
        st.markLinesOutOfStock(parsed.items);
        setIsConfirmDispatchOpen(false);
        showToast(parsed.message, "warning");
      } else if (parsed.kind === "needs_customer") {
        setIsConfirmDispatchOpen(false);
        usePosCartStore.setState({ customerPrompt: true });
        showToast(parsed.message || t("retail.pos.rentNeedsCustomer"), "warning");
      } else {
        showToast(parsed.message || t("pages.Invoices.failedToCreateInvoice"), "error");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const executeSaleCheckout = async (params: SaleSubmitParams) => {
    const st = usePosCartStore.getState();
    const curSaleLines = selectSaleLines(st.lines);
    if (!st.selectedCustomer || curSaleLines.length === 0) return;

    const curSub = selectSaleSubtotal(st.lines);
    const curTotal = Math.max(0, round2(curSub + (st.fees.transport || 0) - (st.fees.discount || 0)));
    const effectivePayment = !params.isCredit ? curTotal : Math.min(params.paymentAmount, curTotal);
    const settleNow = !params.isCredit && effectivePayment + 0.005 >= curTotal;
    const issuedIso = st.billDate ? new Date(st.billDate).toISOString() : null;

    setIsSubmitting(true);
    try {
      const payload = buildSaleInvoicePayload({
        customerId: st.selectedCustomer.customer_id,
        saleLines: curSaleLines,
        fees: st.fees,
        paymentAmount: effectivePayment,
        paymentMethod: params.paymentMethod,
        settleNow,
        jobSite: st.jobSite,
        customerPo: st.customerPo,
        issuedDateIso: issuedIso,
        billDiscountApprovalToken: st.billDiscountApprovalToken,
      });

      const serverInv = await postSaleInvoice(payload, st.idempotencyKey);
      const invId = serverInv?.invoice_id || Math.floor(1000 + Math.random() * 9000);
      const hydratedSaleLines =
        serverInv?.SaleLines ||
        serverInv?.sale_lines ||
        curSaleLines.map((l, idx) => ({
          sale_line_id: idx + 1,
          product_id: l.product_id,
          line_kind: l.line_kind,
          description: l.description,
          unit_label: l.unit_label,
          unit_factor: l.unit_factor,
          qty: l.qty,
          base_qty: l.base_qty,
          unit_price: l.unit_price,
          line_discount: l.line_discount,
          line_total: l.line_total,
          serials: l.serials,
          status: "sold",
        }));

      const hydratedInvoice = {
        ...serverInv,
        invoice_id: invId,
        bill_kind: serverInv?.bill_kind || "sale",
        issued_date: serverInv?.issued_date || issuedIso || serverInv?.createdAt || new Date().toISOString(),
        sub_total: serverInv?.sub_total ?? 0,
        sale_total: serverInv?.sale_total ?? curSub,
        total_amount: serverInv?.total_amount ?? curTotal,
        transport_fee: serverInv?.transport_fee ?? st.fees.transport,
        discount_amount: serverInv?.discount_amount ?? st.fees.discount,
        id_card_status: 0,
        // Cash handed over beyond the total: the server reports it; otherwise it is worked out here.
        ...(serverInv?.change_due != null
          ? { change_due: Number(serverInv.change_due) || 0 }
          : params.tendered != null && params.tendered > curTotal + 0.004 && settleNow
            ? { change_due: round2(params.tendered - curTotal) }
            : {}),
        job_site: serverInv?.job_site ?? (st.jobSite.trim() || null),
        customer_po: serverInv?.customer_po ?? (st.customerPo.trim() || null),
        status: serverInv?.status || (settleNow ? "Completed" : "PendingPayment"),
        Customer: serverInv?.Customer || st.selectedCustomer,
        InvoiceLines: serverInv?.InvoiceLines || [],
        SaleLines: hydratedSaleLines,
        Payments:
          serverInv?.Payments ||
          (effectivePayment > 0
            ? [
                {
                  payment_amount: effectivePayment,
                  method: params.paymentMethod,
                  payment_date: issuedIso || new Date().toISOString(),
                },
              ]
            : []),
      };

      refreshInvoiceData();
      afterOwnSale(curSaleLines);
      queryClient.invalidateQueries({ queryKey: ["approvals", "desk"] });

      setPriceChanges(null);
      setPendingSaleParams(null);
      setLastDispatchedInvoice(hydratedInvoice);

      setTimeout(() => {
        const cust = hydratedInvoice.Customer || st.selectedCustomer;
        const custName =
          cust?.company_name || `${cust?.first_name || ""} ${cust?.last_name || ""}`.trim() || "Walk-in Customer";
        const paid =
          hydratedInvoice.Payments?.reduce((s: number, p: any) => s + Number(p.payment_amount || 0), 0) || 0;
        const qtySum = curSaleLines.reduce((acc, l) => acc + l.qty, 0);
        handlePrintInvoice("pos-dispatch-silent-receipt", {
          invoiceId: hydratedInvoice.invoice_id,
          docNumber: `INV-${hydratedInvoice.invoice_id}`,
          // The short retail receipt is its own kind of print; with it switched off the full bill prints as before.
          docType: receiptSettings.shortSaleReceipt ? "SALE_RECEIPT" : hydratedInvoice.status === "Completed" ? "COMPLETED" : "DISPATCH",
          changeDue: hydratedInvoice.change_due ?? null,
          customerName: custName,
          customerPhone: cust?.phone_number,
          totalItems: curSaleLines.length,
          totalMachines: qtySum,
          subtotal: Number(hydratedInvoice.sale_total ?? curSub),
          transportFee: Number(hydratedInvoice.transport_fee || 0),
          discountAmount: Number(hydratedInvoice.discount_amount || 0),
          grandTotal: Number(hydratedInvoice.total_amount || 0),
          totalPaid: paid,
          balanceDue: Math.max(0, Number(hydratedInvoice.total_amount || 0) - paid),
          billSnapshot: hydratedInvoice,
        });
      }, 350);

      setIsPostDispatchOpen(true);
      resetAll();
    } catch (error: any) {
      const parsed = parseSaleCheckoutError(error);
      if (parsed.kind === "price_changed") {
        const enriched = parsed.changes.map((c) => {
          const hit = curSaleLines.find((l) => l.product_id === c.product_id);
          return { ...c, description: c.description || hit?.description };
        });
        st.applyServerPriceChanges(enriched);
        setPendingSaleParams(params);
        setPriceChanges(enriched);
      } else if (parsed.kind === "out_of_stock") {
        st.markLinesOutOfStock(parsed.items);
        showToast(parsed.message, "warning");
      } else {
        showToast(parsed.message || t("pages.Invoices.failedToCreateInvoice"), "error");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Pane definitions ──────────────────────────────────────────────────────────
  const dispatching = posMode === "dispatch";
  const step = dispatchStep(selectedCustomer, activeItemCount);
  const state = (column: 0 | 1 | 2, done: boolean) => (dispatching && step === column ? "now" : dispatching && done ? "done" : "idle");
  const column = (index: 0 | 1 | 2, children: React.ReactNode) => (
    <Box
      ref={(el: HTMLDivElement | null) => {
        paneRefs.current[index] = el;
      }}
      data-testid={`pos-column-${index}`}
      sx={{ position: "relative", display: "flex", flexDirection: "column", flex: 1, height: "100%", minHeight: 0, minWidth: 0, overflow: "hidden", bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: "16px" }}
    >
      {children}
    </Box>
  );

  const orderCount = cartItems.reduce((n, l) => n + l.borrow_quantity, 0) + saleLines.length;
  const showOrder = () => {
    const smooth = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    paneRefs.current[1]?.querySelector("[data-ledger-scroll]")?.scrollTo?.({ top: 0, behavior: smooth ? "smooth" : "auto" });
  };

  // The Money box on an opened bill leads to the money column.
  const showMoney = () => {
    setIsTerminalOpen(true);
    if (isMobile) setActiveMobilePane(2);
    else requestAnimationFrame(() => paneRefs.current[2]?.querySelector<HTMLElement>("[data-money-scroll]")?.focus());
  };

  const pane1 = column(
    0,
    <>
      <ColumnHeader
        icon="who"
        title={dispatching ? t("invoices.newBill.who") : t("invoices.newBill.whose")}
        state={state(0, Boolean(selectedCustomer) && selectedCustomer?.status !== "Blacklisted")}
      />
      <Box sx={{ position: "relative", flex: 1, overflowY: "auto", minHeight: 0, p: "12px" }}>
        {dispatching ? (
          <PosCustomerPanel
            selectedCustomer={selectedCustomer}
            onSelectCustomer={setSelectedCustomer}
            onBehalfOfCustomer={onBehalfOfCustomer}
            onChangeOnBehalfOfCustomer={setOnBehalfOfCustomer}
          />
        ) : (
          <ManageSearchPanel onSelectInvoice={setSelectedManageInvoiceId} selectedInvoiceId={selectedManageInvoiceId} />
        )}
      </Box>
    </>,
  );

  const pane2 = column(
    1,
    <>
      <ColumnHeader
        icon="what"
        title={t("invoices.newBill.what")}
        state={dispatching && step === 1 ? "now" : "idle"}
        right={
          dispatching ? (
            activeItemCount > 0 && (
              <>
                <ButtonBase
                  aria-label={`${t("invoices.newBill.showOrder")}: ${orderCount}`}
                  onClick={showOrder}
                  sx={{ minWidth: 44, height: 44, borderRadius: "22px", color: "inherit" }}
                >
                  <Box component="span" data-testid="order-count" sx={{ minWidth: 30, height: 30, px: "8px", borderRadius: "15px", bgcolor: "#047857", color: "#fff", fontSize: 15, fontWeight: 800, lineHeight: "30px", fontVariantNumeric: "tabular-nums" }}>
                    {orderCount}
                  </Box>
                </ButtonBase>
                <IconButton aria-label={t("pages.Invoices.clearCart")} title={t("invoices.newBill.removeAll")} onClick={() => setIsClearCartOpen(true)} sx={{ width: 44, height: 44, mr: "-8px", color: "inherit" }}>
                  <Icon name="x" size={22} />
                </IconButton>
              </>
            )
          ) : activeInvoice ? (
            <Typography sx={{ fontSize: 14, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
              INV-{activeInvoice.invoice_id}
            </Typography>
          ) : null
        }
      />
      <Box sx={{ flex: 1, overflow: "hidden", minHeight: 0 }}>
        {dispatching ? (
          <PosLedgerPanel cartItems={cartItems} setCartItems={setCartItems} showToast={showToast} />
        ) : (
          <LockWhileLoading locked={isInvoicePreview} loading={isInvoiceFetching}>
            <ManageLedgerPanel invoice={activeInvoice} onOpenReturn={() => setIsReturnModalOpen(true)} onOpenMoney={showMoney} />
          </LockWhileLoading>
        )}
      </Box>
    </>,
  );

  const pane3 = column(
    2,
    dispatching ? (
      <PosCheckoutPanel
        cartItems={cartItems}
        selectedCustomer={selectedCustomer}
        fees={fees}
        setFees={setFees}
        isCollapsed={!isMobile && !isTerminalOpen}
        hideCollapse={isMobile}
        onToggleCollapse={() => setIsTerminalOpen(!isTerminalOpen)}
        onConfirmDispatch={() => void requestDispatch()}
        onConfirmSale={(params) => void executeSaleCheckout(params)}
        onPrintEstimate={() => setIsEstimatePrintOpen(true)}
        onBlocked={handleBlocked}
        isSubmitting={isSubmitting}
        billDate={billDate}
        onBillDateChange={setBillDate}
        onApplyBillDateToLines={applyBillDateToLines}
        heldDocumentType={heldDocumentType}
        onHeldDocumentTypeChange={setHeldDocumentType}
      />
    ) : (
      <LockWhileLoading locked={isInvoicePreview} loading={isInvoiceFetching}>
        <ManageFinancialPanel
          invoice={activeInvoice}
          showToast={showToast}
          isCollapsed={!isTerminalOpen}
          onToggleCollapse={() => setIsTerminalOpen(!isTerminalOpen)}
          onInvoiceDeleted={() => setSelectedManageInvoiceId(null)}
        />
      </LockWhileLoading>
    ),
  );

  const settling = posMode === "settle";

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        // The page itself never scrolls (except settling on a phone): only the columns do.
        height: settling ? { xs: "auto", md: "calc(100vh - 88px)" } : "calc(100dvh - 88px)",
        minHeight: settling ? { xs: "calc(100vh - 88px)", md: "auto" } : 0,
        overflow: settling ? { xs: "visible", md: "hidden" } : "hidden",
        gap: "12px",
      }}
    >
      <ModeTabs mode={posMode} onChange={switchPosMode} />

      <Box sx={{ flexGrow: 1, minHeight: 0, containerType: isMobile || settling ? "normal" : "inline-size", overflow: settling && isMobile ? "visible" : "hidden", ...(settling && { borderRadius: "14px", bgcolor: (th) => (th.palette.mode === "dark" ? "background.default" : "transparent") }) }}>
        {settling ? (
          <CustomerSettlementView initialCustomerId={search.customer} showToast={showToast} />
        ) : !isMobile ? (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: `clamp(210px, 24cqw, 270px) minmax(0, 1fr) ${isTerminalOpen ? "clamp(260px, 32cqw, 328px)" : "70px"}`,
              gridTemplateRows: "minmax(0, 1fr)",
              gap: "12px",
              height: "100%",
              overflow: "hidden",
            }}
          >
            {pane1}
            {pane2}
            {pane3}
          </Box>
        ) : (
          <Box sx={{ display: "flex", height: "100%", minHeight: 0, overflow: "hidden" }}>
            {[pane1, pane2, pane3][activeMobilePane]}
          </Box>
        )}
      </Box>

      {isMobile && !settling && (
        <PaneNav
          value={activeMobilePane}
          onChange={setActiveMobilePane}
          items={[
            { icon: "who", label: dispatching ? t("invoices.newBill.who") : t("invoices.newBill.whose"), badge: dispatching && selectedCustomer ? "✓" : "" },
            {
              icon: "what",
              label: t("invoices.newBill.what"),
              badge: dispatching ? orderCount || "" : "",
            },
            { icon: "cash", label: t("invoices.newBill.much"), badge: "" },
          ]}
        />
      )}

      <ConfirmGiveDialog
        open={isConfirmDispatchOpen}
        onClose={() => setIsConfirmDispatchOpen(false)}
        onGive={(print) => void executeDispatch(print)}
        submitting={isSubmitting}
        billDateIso={billDateIso}
        customer={selectedCustomer}
        onBehalfOf={onBehalfOfCustomer}
        rentals={cartItems}
        sales={isMixedCart ? saleLines : []}
        fees={fees}
        total={grandTotal}
        balance={balanceDue}
      />

      <AfterGiveDialog
        open={isPostDispatchOpen}
        onClose={() => setIsPostDispatchOpen(false)}
        onPrint={() => setIsDispatchPrintOpen(true)}
        invoice={lastDispatchedInvoice}
      />

      {/* ── Silent / Immediate Print Mount for Newly Created Invoice ─────────────── */}
      {lastDispatchedInvoice && (
        <InvoiceReceipt
          id="pos-dispatch-silent-receipt"
          invoice={lastDispatchedInvoice}
        />
      )}

      {/* ── Dispatched Invoice Print & Customizer Dialog ─────────────────────────── */}
      {lastDispatchedInvoice && (
        <ReceiptPrintDialog
          open={isDispatchPrintOpen}
          onClose={() => setIsDispatchPrintOpen(false)}
          invoice={lastDispatchedInvoice}
          title={t("pages.Invoices.posBillInv", { invoice_id: lastDispatchedInvoice.invoice_id })}
        />
      )}

      {/* ── Mid-way Quotation / Estimate Print & Customizer Dialog ───────────────── */}
      <ReceiptPrintDialog
        open={isEstimatePrintOpen}
        onClose={() => setIsEstimatePrintOpen(false)}
        isDraft={true}
        draftData={{
          customer: selectedCustomer,
          onBehalfOfCustomer,
          items: cartItems,
          saleLines: retailEnabled ? saleLines : [],
          fees,
        }}
        title={t("pages.Invoices.quotationEstimateSlipPreview")}
      />

      <ClearCartDialog
        open={isClearCartOpen}
        onClose={() => setIsClearCartOpen(false)}
        onClear={() => {
          clearCart();
          setIsClearCartOpen(false);
        }}
      />

      {retailEnabled && priceChanges && (
        <PriceChangedDialog
          open={true}
          changes={priceChanges}
          submitting={isSubmitting}
          onClose={() => {
            setPriceChanges(null);
            setPendingSaleParams(null);
            setPendingMixedPrint(null);
          }}
          onConfirm={() => {
            const p = pendingSaleParams;
            const mixedPrint = pendingMixedPrint;
            setPriceChanges(null);
            setPendingMixedPrint(null);
            if (mixedPrint !== null) void executeMixedDispatch(mixedPrint);
            else if (p) void executeSaleCheckout(p);
          }}
        />
      )}

      {/* ── Return Dialog ─────────────────────────────────────────────────────────── */}
      {posMode === "manage" && (
        <ReturnSettlementDialog
          open={isReturnModalOpen}
          onClose={() => setIsReturnModalOpen(false)}
          invoice={activeInvoice}
          showToast={showToast}
        />
      )}

      {/* ── Toast ────────────────────────────────────────────────────────────────── */}
      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity={toast.severity}
          variant="filled"
          sx={{ width: "100%", fontWeight: 700, boxShadow: 4, borderRadius: 2 }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
