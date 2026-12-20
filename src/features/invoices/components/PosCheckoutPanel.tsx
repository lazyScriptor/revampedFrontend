import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Typography,
  TextField,
  InputAdornment,
  Button,
  Tooltip,
  IconButton,
  alpha,
  useTheme,
} from "@mui/material";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import { useTranslation } from "react-i18next";
import { CartItem, calculateLineMath } from "./PosLedgerPanel";
import { BillDateControl } from "./BillDateControl";
import { useRetailEnabled } from "@/features/retail/useRetailEnabled";
import { selectSaleLines, selectSaleSubtotal, usePosCartStore } from "../store/posCartStore";
import { SaleCheckoutSection, type SaleSubmitParams } from "@/features/retail/pos/SaleCheckoutSection";
import { mixedCartTotals, suggestedMixedPayment } from "../lib/mixedBill";
import { ReasonChips, isReasonValid } from "@/components/ui/ReasonChips";
import { useActivitySettings } from "@/features/activity/hooks/useActivityHooks";
import type { ReasonValue } from "@/features/activity/types";
import { BillPaperSummary } from "./visual/BillPaperSummary";
import { HeldDocumentCard, HeldDocumentPicker } from "./visual/HeldDocumentCard";
import { PaymentMethodTiles } from "./visual/PaymentMethodTiles";
import { formatCustomerDisplayName, type HeldDocumentType } from "./visual/heldDocument";
import { resolveReasonLabel } from "./visual/reasonLabel";

const MONO = "'JetBrains Mono', monospace";
const NUM = { fontFamily: MONO, fontVariantNumeric: "tabular-nums" } as const;

interface PosCheckoutPanelProps {
  cartItems: CartItem[];
  selectedCustomer: any | null;
  fees: { transport: number; discount: number; advance: number; advance_payment_method?: string; discount_reason?: ReasonValue | null };
  setFees: React.Dispatch<React.SetStateAction<any>>;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onConfirmDispatch: () => void;
  onConfirmSale?: (params: SaleSubmitParams) => void;
  onPrintEstimate?: () => void;
  isSubmitting: boolean;
  billDate?: string | null;
  onBillDateChange?: (value: string | null) => void;
  onApplyBillDateToLines?: (day: string) => void;
  heldDocumentType?: HeldDocumentType;
  onHeldDocumentTypeChange?: (value: HeldDocumentType) => void;
}

export function PosCheckoutPanel({
  cartItems,
  selectedCustomer,
  fees,
  setFees,
  isCollapsed,
  onToggleCollapse,
  onConfirmDispatch,
  onConfirmSale,
  onPrintEstimate,
  isSubmitting,
  billDate = null,
  onBillDateChange,
  onApplyBillDateToLines,
  heldDocumentType: controlledDocType,
  onHeldDocumentTypeChange,
}: PosCheckoutPanelProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { data: activitySettings } = useActivitySettings();
  const retailEnabled = useRetailEnabled();
  const allStoreLines = usePosCartStore((s) => s.lines);
  const storeDocType = usePosCartStore((s) => s.heldDocumentType);
  const setStoreDocType = usePosCartStore((s) => s.setHeldDocumentType);

  const heldDocumentType = controlledDocType !== undefined ? controlledDocType : storeDocType;
  const setHeldDocumentType = onHeldDocumentTypeChange ?? setStoreDocType;

  const saleLines = useMemo(() => (retailEnabled ? selectSaleLines(allStoreLines) : []), [retailEnabled, allStoreLines]);
  const saleSubTotal = useMemo(() => (retailEnabled ? selectSaleSubtotal(allStoreLines) : 0), [retailEnabled, allStoreLines]);
  const isSaleOnly = retailEnabled && cartItems.length === 0 && saleLines.length > 0;

  // Money math — unchanged from original implementation.
  const rentalSubTotal = useMemo(
    () => cartItems.reduce((total, item) => total + calculateLineMath(item).lineCost, 0),
    [cartItems],
  );
  const isMixed = retailEnabled && cartItems.length > 0 && saleLines.length > 0;
  const subTotal = isSaleOnly ? saleSubTotal : isMixed ? rentalSubTotal + saleSubTotal : rentalSubTotal;
  const grandTotal = isMixed
    ? mixedCartTotals(rentalSubTotal, saleSubTotal, fees).total
    : Math.max(0, subTotal + fees.transport - fees.discount);
  const balanceDue = Math.max(0, grandTotal - fees.advance);

  // Inline fee editor state (for tappable Transport & Discount rows)
  const [editingFee, setEditingFee] = useState<"transport" | "discount" | null>(null);
  const [feeDraft, setFeeDraft] = useState("");

  // The payment box starts at the goods total and follows it until the cashier types their own amount.
  const [advanceTouched, setAdvanceTouched] = useState(false);
  const autoAdvance = useRef<number | null>(null);
  useEffect(() => {
    if (!isMixed) {
      if (autoAdvance.current != null) {
        const auto = autoAdvance.current;
        setFees((prev: any) => (prev.advance === auto ? { ...prev, advance: 0 } : prev));
        autoAdvance.current = null;
      }
      setAdvanceTouched(false);
      return;
    }
    if (advanceTouched) return;
    const suggested = suggestedMixedPayment(saleSubTotal);
    autoAdvance.current = suggested;
    setFees((prev: any) =>
      prev.advance === suggested
        ? prev
        : { ...prev, advance: suggested, advance_payment_method: prev.advance_payment_method || "Cash" },
    );
  }, [isMixed, saleSubTotal, advanceTouched, setFees]);

  const handleFeeChange = (field: string, value: string) => {
    const num = parseFloat(value);
    if (field === "advance") setAdvanceTouched(true);
    setFees((prev: any) => ({
      ...prev,
      [field]: isNaN(num) ? 0 : Math.max(0, num),
      ...(field === "advance"
        ? {
            advance_payment_method:
              prev.advance_payment_method && prev.advance_payment_method !== "WalletDeposit"
                ? prev.advance_payment_method
                : "Cash",
          }
        : {}),
    }));
  };

  const handleStartFeeEdit = (field: "transport" | "discount") => {
    setEditingFee(field);
    setFeeDraft(String(fees[field] || ""));
  };

  const handleDraftFeeChange = (v: string) => {
    setFeeDraft(v);
    if (editingFee) {
      handleFeeChange(editingFee, v);
    }
  };

  const handleApplyWallet = () => {
    if (selectedCustomer?.deposit_balance) {
      setAdvanceTouched(true);
      const maxApplicable = Math.min(Number(selectedCustomer.deposit_balance), grandTotal);
      setFees((prev: any) => ({
        ...prev,
        advance: maxApplicable,
        advance_payment_method: "WalletDeposit",
      }));
    }
  };

  const goodsBlocked =
    isMixed &&
    (saleLines.some((l) => l.out_of_stock) ||
      saleLines.some((l) => l.tracking === "serial" && (l.serials?.length ?? 0) !== Math.max(1, Math.round(l.base_qty))));
  const discountReason = fees.discount_reason ?? null;
  const discountNeedsReason = fees.discount > 0 && !isReasonValid(discountReason, true);
  const resolvedCheckoutDiscountLabel = discountReason?.key
    ? resolveReasonLabel(discountReason.key, "discount", activitySettings, i18n.language)
    : "";
  const checkoutDiscountReasonText =
    fees.discount > 0 && resolvedCheckoutDiscountLabel
      ? `${t("reasons.reasonLabel")}: ${resolvedCheckoutDiscountLabel}${discountReason?.note ? ` — ${discountReason.note}` : ""}`
      : null;
  const canDispatch =
    !!selectedCustomer &&
    !(isMixed && selectedCustomer.is_walk_in) &&
    cartItems.length > 0 &&
    !isSubmitting &&
    !goodsBlocked &&
    !discountNeedsReason;

  const border = (theme.palette as any).border?.subtle || theme.palette.divider;
  const customerName = formatCustomerDisplayName(selectedCustomer);

  // ── Collapsed sidebar strip ──────────────────────────────────────────────────
  if (isCollapsed) {
    return (
      <Box
        onClick={onToggleCollapse}
        sx={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          alignItems: "center",
          py: 3,
          gap: 3,
          cursor: "pointer",
          bgcolor: "background.paper",
          color: "text.primary",
          "&:hover": { bgcolor: "action.hover" },
          transition: "background-color 0.2s",
        }}
      >
        <Tooltip title={t("invoices.PosCheckoutPanel.expandCheckout")} placement="left">
          <IconButton color="inherit" aria-label={t("invoices.PosCheckoutPanel.expandCheckout")} sx={{ minWidth: 44, minHeight: 44 }}>
            <ChevronLeftIcon />
          </IconButton>
        </Tooltip>
        <Typography
          sx={{
            writingMode: "vertical-rl",
            transform: "rotate(180deg)",
            fontWeight: 700,
            letterSpacing: 1,
            fontSize: "14px",
            whiteSpace: "nowrap",
            color: balanceDue > 0 ? "error.main" : "success.dark",
            ...NUM,
          }}
        >
          {t("invoices.PosCheckoutPanel.totalRs", { grandTotal: grandTotal.toLocaleString() })}
        </Typography>
      </Box>
    );
  }

  // ── Full visual checkout panel ───────────────────────────────────────────────
  const balanceState: "owes" | "settled" = balanceDue > 0 ? "owes" : "settled";
  const balanceLabel =
    balanceDue > 0
      ? t("invoices.PosCheckoutPanel.remainingBalance")
      : grandTotal > 0
        ? t("invoices.FinancialPanel.settled")
        : t("invoices.PosCheckoutPanel.remainingBalance");

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
        maxHeight: "100%",
        bgcolor: alpha(theme.palette.text.primary, 0.025),
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <Box
        sx={{
          flexShrink: 0,
          px: 2,
          py: 1,
          bgcolor: "background.paper",
          borderBottom: `1px solid ${border}`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Box
            aria-hidden
            sx={{
              width: 9,
              height: 9,
              borderRadius: "50%",
              bgcolor: canDispatch ? "success.main" : "primary.main",
            }}
          />
          <Typography sx={{ color: "text.primary", fontWeight: 700, fontSize: "14px" }}>
            {t("pages.Invoices.checkout")}
          </Typography>
        </Box>
        <IconButton
          onClick={onToggleCollapse}
          aria-label={t("invoices.FinancialPanel.collapse")}
          sx={{ minWidth: 44, minHeight: 44 }}
        >
          <ChevronRightIcon fontSize="small" />
        </IconButton>
      </Box>

      {isSaleOnly ? (
        <SaleCheckoutSection
          isSubmitting={isSubmitting}
          billDate={billDate}
          onBillDateChange={onBillDateChange}
          onSellAndPrint={(params) => onConfirmSale?.(params)}
        />
      ) : (
        <>
          {/* Scrollable body */}
          <Box
            sx={{
              flexGrow: 1,
              minHeight: 0,
              overflowY: "auto",
              WebkitOverflowScrolling: "touch",
              p: 1.5,
              display: "flex",
              flexDirection: "column",
              gap: 1.5,
              "& > *": { flexShrink: 0 },
            }}
          >
            {/* 1. Bill date: Today / Change */}
            {onBillDateChange && (
              <BillDateControl
                value={billDate}
                onChange={onBillDateChange}
                onApplyToLines={onApplyBillDateToLines}
                hasLines={cartItems.length > 0}
              />
            )}

            {/* 2. Visual Bill Paper Totals + Tappable Transport / Discount controls */}
            <BillPaperSummary
              subTotal={subTotal}
              mixed={isMixed}
              rent={rentalSubTotal}
              items={saleSubTotal}
              subtotalLabel={t("invoices.PosCheckoutPanel.subtotalItems", { cartItemsCount: cartItems.length })}
              transport={fees.transport}
              discount={fees.discount}
              discountReasonText={checkoutDiscountReasonText}
              total={grandTotal}
              paid={fees.advance}
              balanceState={balanceState}
              balanceAmount={balanceDue}
              balanceLabel={balanceLabel}
              totalTestId="checkout-total"
              editable
              editingField={editingFee}
              onStartEdit={handleStartFeeEdit}
              feeEditor={
                editingFee
                  ? {
                      field: editingFee,
                      value: fees[editingFee] || 0,
                      draft: feeDraft,
                      onDraftChange: handleDraftFeeChange,
                      onSave: () => setEditingFee(null),
                      onCancel: () => setEditingFee(null),
                      quickAmounts: editingFee === "transport" ? [0, 500, 1000, 2000] : [0, 100, 500, 1000],
                      extraContent:
                        editingFee === "discount" && fees.discount > 0 ? (
                          <ReasonChips
                            list="discount"
                            value={discountReason}
                            onChange={(r) => setFees((prev: any) => ({ ...prev, discount_reason: r }))}
                            required
                            error={discountNeedsReason}
                          />
                        ) : undefined,
                    }
                  : null
              }
            />

            {/* Show discount reason selector directly if discount > 0 and editor is closed */}
            {fees.discount > 0 && editingFee !== "discount" && (
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: "12px",
                  border: `1px solid ${discountNeedsReason ? theme.palette.warning.main : border}`,
                  bgcolor: "background.paper",
                }}
              >
                <ReasonChips
                  list="discount"
                  value={discountReason}
                  onChange={(r) => setFees((prev: any) => ({ ...prev, discount_reason: r }))}
                  required
                  error={discountNeedsReason}
                />
              </Box>
            )}

            {/* 3. Advance Payment with Method Icon Tiles */}
            <Box
              sx={{
                p: 1.75,
                borderRadius: "12px",
                border: `1px solid ${border}`,
                bgcolor: "background.paper",
                display: "flex",
                flexDirection: "column",
                gap: 1.25,
              }}
            >
              <Typography sx={{ fontSize: "14px", fontWeight: 700, color: "text.primary" }}>
                {isMixed ? t("retail.pos.itemsPlusDeposit") : t("invoices.PosCheckoutPanel.advancePayment")}
              </Typography>

              {selectedCustomer && Number(selectedCustomer.deposit_balance) > 0 && (
                <Box
                  sx={{
                    p: 1.25,
                    bgcolor: alpha(theme.palette.success.main, 0.08),
                    border: `1px solid ${alpha(theme.palette.success.main, 0.35)}`,
                    borderRadius: "10px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 1,
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
                    <AccountBalanceWalletOutlinedIcon sx={{ fontSize: 20, color: "success.dark", flexShrink: 0 }} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: "12.5px", color: "success.dark", fontWeight: 700 }}>
                        {t("invoices.PosCheckoutPanel.clientWallet")}
                      </Typography>
                      <Typography sx={{ fontSize: "14px", color: "text.primary", fontWeight: 700, ...NUM }}>
                        Rs. {Number(selectedCustomer.deposit_balance).toLocaleString()}
                      </Typography>
                    </Box>
                  </Box>
                  <Button
                    size="small"
                    variant="outlined"
                    color="success"
                    onClick={handleApplyWallet}
                    sx={{ minHeight: 44, textTransform: "none", fontWeight: 700, borderRadius: "10px" }}
                  >
                    {t("common.apply")}
                  </Button>
                </Box>
              )}

              <TextField
                label={isMixed ? t("retail.pos.itemsPlusDeposit") : t("invoices.PosCheckoutPanel.collectedNow")}
                type="number"
                size="small"
                fullWidth
                value={fees.advance || ""}
                onChange={(e) => handleFeeChange("advance", e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Typography component="span" sx={{ fontWeight: 700, color: "text.secondary", ...NUM }}>
                          Rs.
                        </Typography>
                      </InputAdornment>
                    ),
                    endAdornment:
                      grandTotal > 0 && fees.advance !== grandTotal ? (
                        <InputAdornment position="end">
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => handleFeeChange("advance", String(grandTotal))}
                            sx={{
                              minHeight: 34,
                              px: 1,
                              borderRadius: "8px",
                              fontSize: "12.5px",
                              fontWeight: 700,
                              textTransform: "none",
                              whiteSpace: "nowrap",
                              ...NUM,
                            }}
                          >
                            {t("invoices.VisualPanel.payFull")}
                          </Button>
                        </InputAdornment>
                      ) : undefined,
                  },
                  htmlInput: {
                    min: 0,
                    style: { ...NUM, fontWeight: 700, fontSize: "18px" },
                  },
                }}
              />

              {fees.advance > 0 && fees.advance_payment_method !== "WalletDeposit" && (
                <PaymentMethodTiles
                  label={t("invoices.PosCheckoutPanel.advancePaidBy")}
                  value={fees.advance_payment_method || "Cash"}
                  onChange={(m) => setFees((prev: any) => ({ ...prev, advance_payment_method: m }))}
                />
              )}
            </Box>

            {/* 4. Kept Identity Document Picker + Flippable Card Preview */}
            <Box
              sx={{
                p: 1.75,
                borderRadius: "12px",
                border: `1px solid ${border}`,
                bgcolor: "background.paper",
                display: "flex",
                flexDirection: "column",
                gap: 1.25,
              }}
            >
              <Typography sx={{ fontSize: "14px", fontWeight: 700, color: "text.primary" }}>
                {t("invoices.VisualPanel.doc.sectionTitle")}
              </Typography>

              <HeldDocumentPicker
                value={heldDocumentType}
                onChange={setHeldDocumentType}
                disabled={isSubmitting}
              />

              <HeldDocumentCard
                type={heldDocumentType}
                held={heldDocumentType !== null}
                customerName={customerName || undefined}
                documentNumber={selectedCustomer?.nic_number || null}
                keptAt={billDate ? new Date(billDate).toISOString() : null}
                readOnly
              />
            </Box>
          </Box>

          {/* Footer: Print estimate + Dispatch CTA */}
          <Box
            sx={{
              flexShrink: 0,
              p: 1.75,
              bgcolor: "background.paper",
              borderTop: `1px solid ${border}`,
              display: "flex",
              flexDirection: "column",
              gap: 1,
            }}
          >
            {!selectedCustomer && (
              <Typography sx={{ fontSize: "13px", color: "text.secondary", textAlign: "center" }}>
                {t("invoices.PosCheckoutPanel.selectAClientToEnable")}
              </Typography>
            )}
            {selectedCustomer && cartItems.length === 0 && (
              <Typography sx={{ fontSize: "13px", color: "text.secondary", textAlign: "center" }}>
                {t("invoices.PosCheckoutPanel.addEquipmentToTheOrder")}
              </Typography>
            )}
            {selectedCustomer && cartItems.length > 0 && discountNeedsReason && (
              <Typography sx={{ fontSize: "13px", color: "warning.dark", textAlign: "center", fontWeight: 700 }}>
                {t("reasons.discountReasonRequired")}
              </Typography>
            )}

            {cartItems.length > 0 && onPrintEstimate && (
              <Button
                variant="outlined"
                fullWidth
                disabled={!selectedCustomer}
                onClick={onPrintEstimate}
                startIcon={<PrintOutlinedIcon />}
                sx={{
                  minHeight: 44,
                  py: 1,
                  borderRadius: "10px",
                  fontSize: "14px",
                  fontWeight: 700,
                  lineHeight: 1.35,
                  textAlign: "center",
                  textTransform: "none",
                  borderColor: theme.palette.mode === "dark" ? theme.palette.divider : (theme.palette as any).border?.strong || theme.palette.divider,
                  color: "text.primary",
                  bgcolor: "background.paper",
                }}
              >
                {t("invoices.PosCheckoutPanel.printQuotationEstimateSlip")}
              </Button>
            )}

            <Button
              variant="contained"
              color="success"
              fullWidth
              disableElevation
              disabled={!canDispatch}
              onClick={onConfirmDispatch}
              startIcon={<RocketLaunchIcon />}
              sx={{
                minHeight: 48,
                borderRadius: "10px",
                fontSize: "15px",
                fontWeight: 700,
                textTransform: "none",
              }}
            >
              {isSubmitting
                ? t("invoices.PosCheckoutPanel.processing")
                : isMixed
                  ? t("retail.pos.dispatchAndPrint")
                  : t("invoices.PosCheckoutPanel.placeDispatchOrder")}
            </Button>
          </Box>
        </>
      )}
    </Box>
  );
}
