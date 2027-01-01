import { useFeature } from "@/features/plan/usePlan";
import { useEffect, useMemo, useRef, useState } from "react";
import { Box, ButtonBase, IconButton, Tooltip, Typography } from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { useTranslation } from "react-i18next";
import { CartItem, calculateLineMath } from "./PosLedgerPanel";
import { BillDateControl, toLocalInputValue } from "./BillDateControl";
import { useRetailEnabled } from "@/features/retail/useRetailEnabled";
import { selectSaleLines, selectSaleSubtotal, usePosCartStore } from "../store/posCartStore";
import { SaleCheckoutSection, type SaleSubmitParams } from "@/features/retail/pos/SaleCheckoutSection";
import { hardwareTotal, rentalBillTotal } from "../lib/hardware";
import { mixedCartTotals, suggestedMixedPayment } from "../lib/mixedBill";
import { isReasonValid } from "@/components/ui/ReasonChips";
import type { ReasonValue } from "@/features/activity/types";
import { formatCustomerDisplayName, type HeldDocumentType } from "./visual/heldDocument";
import { BigAction, ColumnHeader, Icon, LetterFace, MoneyInput, NoteButtons, PaymentTiles } from "@/components/ui/pictures";
import { SeasonPart } from "@/features/season/SeasonPart";
import { useSeason } from "@/features/season/useSeason";
import { dayMonth } from "./newBill/days";
import { dispatchStep, FeeTiles, focusRing, GREEN, money, NUM, PickTile, RED, SumRow } from "./newBill/shared";

const DOCUMENTS = [
  { type: "nic", icon: "nic", label: "invoices.newBill.nic" },
  { type: "driving_licence", icon: "lic", label: "invoices.newBill.lic" },
  { type: "passport", icon: "pass", label: "invoices.newBill.pass" },
] as const;

/** Read out, not seen. */
const HIDDEN = { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" } as const;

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
  /** The grey Give button was pressed: which column is missing something, and what. */
  onBlocked?: (column: 0 | 1 | 2, message: string) => void;
  /** Every machine needs the day it comes back. */
  askReturnDay?: boolean;
  /** One column at a time: there is nothing to collapse. */
  hideCollapse?: boolean;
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
  onBlocked,
  hideCollapse,
  askReturnDay = false,
}: PosCheckoutPanelProps) {
  const { t, i18n } = useTranslation();
  const [announced, setAnnounced] = useState("");
  const retailEnabled = useRetailEnabled();
  const keepsIds = useFeature("invoices.held_id");
  const allStoreLines = usePosCartStore((s) => s.lines);
  const storeDocType = usePosCartStore((s) => s.heldDocumentType);
  const setStoreDocType = usePosCartStore((s) => s.setHeldDocumentType);

  const heldDocumentType = controlledDocType !== undefined ? controlledDocType : storeDocType;
  const setHeldDocumentType = onHeldDocumentTypeChange ?? setStoreDocType;

  const saleLines = useMemo(() => (retailEnabled ? selectSaleLines(allStoreLines) : []), [retailEnabled, allStoreLines]);
  const saleSubTotal = useMemo(() => (retailEnabled ? selectSaleSubtotal(allStoreLines) : 0), [retailEnabled, allStoreLines]);
  const hardware = hardwareTotal(usePosCartStore((s) => s.hardware));
  // Hardware goes on a bill with a machine: with only goods picked, the button asks for one.
  const isSaleOnly = retailEnabled && cartItems.length === 0 && saleLines.length > 0 && hardware === 0;

  // Money math — unchanged from original implementation.
  const rentalSubTotal = useMemo(
    () => cartItems.reduce((total, item) => total + calculateLineMath(item).lineCost, 0),
    [cartItems],
  );
  const isMixed = retailEnabled && cartItems.length > 0 && saleLines.length > 0;
  const season = useSeason();
  const billItems = useMemo(
    () => cartItems.map((i) => ({ key: i.cart_id, equipmentId: i.equipment_id, name: i.equipment_name, imageUrl: i.image_url, qty: i.borrow_quantity })),
    [cartItems],
  );
  const subTotal = isSaleOnly ? saleSubTotal : isMixed ? rentalSubTotal + saleSubTotal : rentalSubTotal;
  const grandTotal = isMixed
    ? mixedCartTotals(rentalSubTotal, saleSubTotal, fees, hardware).total
    : rentalBillTotal(subTotal, fees, hardware);
  const balanceDue = Math.max(0, grandTotal - fees.advance);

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

  // The wallet is the chosen way of paying.
  const walletUsed = fees.advance > 0 && fees.advance_payment_method === "WalletDeposit";

  // Tapping it again takes the wallet off.
  const handleApplyWallet = () => {
    if (walletUsed) {
      setAdvanceTouched(true);
      setFees((prev: any) => ({ ...prev, advance: 0, advance_payment_method: "Cash" }));
      return;
    }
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
  const noReturnDay = askReturnDay && cartItems.some((i) => !i.track_overdue);
  const blacklisted = selectedCustomer?.status === "Blacklisted";
  const canDispatch =
    !!selectedCustomer &&
    !blacklisted &&
    !(isMixed && selectedCustomer.is_walk_in) &&
    cartItems.length > 0 &&
    !isSubmitting &&
    !goodsBlocked &&
    !noReturnDay &&
    !discountNeedsReason;

  // What is missing, in the order the columns are filled: the word on the button and the sentence behind it.
  const blocked: { column: 0 | 1 | 2; word: string; reason: string } | null = !selectedCustomer
    ? { column: 0, word: t("invoices.newBill.who"), reason: t("invoices.PosCheckoutPanel.selectAClientToEnable") }
    : blacklisted
      ? { column: 0, word: t("invoices.newBill.who"), reason: t("invoices.newBill.doNotGive") }
      : isMixed && selectedCustomer.is_walk_in
        ? { column: 0, word: t("invoices.newBill.who"), reason: t("retail.pos.rentNeedsCustomer") }
        : cartItems.length === 0
          ? { column: 1, word: t("invoices.newBill.what"), reason: t("invoices.PosCheckoutPanel.addEquipmentToTheOrder") }
          : goodsBlocked
            ? {
                column: 1,
                word: t("invoices.newBill.what"),
                reason: saleLines.some((l) => l.out_of_stock) ? t("retail.pos.resolveStockFirst") : t("retail.pos.selectSerialsFirst"),
              }
            : noReturnDay
              ? { column: 1, word: t("risk.returnDay"), reason: t("risk.returnDayHint") }
            : discountNeedsReason
              ? { column: 2, word: t("invoices.newBill.why"), reason: t("reasons.discountReasonRequired") }
              : null;

  const step = dispatchStep(selectedCustomer, cartItems.length + saleLines.length);
  const customerName = formatCustomerDisplayName(selectedCustomer);
  const wallet = Number(selectedCustomer?.deposit_balance) || 0;
  const mixedOrFee = isMixed || fees.transport > 0 || fees.discount > 0 || hardware > 0;

  // ── Collapsed sidebar strip ──────────────────────────────────────────────────
  if (isCollapsed) {
    return (
      <Box
        onClick={onToggleCollapse}
        sx={{ display: "flex", flexDirection: "column", height: "100%", alignItems: "center", py: 1, gap: 2, cursor: "pointer", "&:hover": { bgcolor: "action.hover" } }}
      >
        <Tooltip title={t("invoices.PosCheckoutPanel.expandCheckout")} placement="left">
          <IconButton color="inherit" aria-label={t("invoices.PosCheckoutPanel.expandCheckout")} sx={{ width: 44, height: 44 }}>
            <ChevronLeftIcon />
          </IconButton>
        </Tooltip>
        <Icon name="cash" size={26} />
        <Typography sx={{ writingMode: "vertical-rl", transform: "rotate(180deg)", fontWeight: 800, fontSize: 16, whiteSpace: "nowrap", color: balanceDue > 0 ? RED : GREEN, ...NUM }}>
          {t("invoices.PosCheckoutPanel.totalRs", { grandTotal: grandTotal.toLocaleString() })}
        </Typography>
      </Box>
    );
  }

  const dated = billDate ? dayMonth(billDate, i18n.language) : t("time.today");

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0, overflow: "hidden", containerType: "inline-size" }}>
      <ColumnHeader
        icon="cash"
        title={t("invoices.newBill.much")}
        state={step === 2 ? "now" : "idle"}
        right={
          <>
            {onBillDateChange && (
              <ButtonBase
                aria-label={billDate ? t("invoices.BillDateControl.title") : t("invoices.BillDateControl.billDateNow")}
                onClick={() => {
                  if (!billDate) onBillDateChange(toLocalInputValue(new Date()));
                }}
                sx={{ display: "flex", gap: "6px", minHeight: 44, px: "6px", borderRadius: "8px", fontSize: 14, fontWeight: 700, color: "inherit", whiteSpace: "nowrap", ...NUM, ...focusRing, "@container (max-width: 300px)": { "& svg": { display: "none" } } }}
              >
                <Icon name="cal" size={20} />
                {dated}
              </ButtonBase>
            )}
            {!hideCollapse && (
              <IconButton onClick={onToggleCollapse} aria-label={t("invoices.FinancialPanel.collapse")} sx={{ width: 44, height: 44, mr: "-8px", color: "inherit" }}>
                <ChevronRightIcon fontSize="small" />
              </IconButton>
            )}
          </>
        }
      />

      {isSaleOnly ? (
        <SaleCheckoutSection isSubmitting={isSubmitting} billDate={billDate} onBillDateChange={onBillDateChange} onSellAndPrint={(params) => onConfirmSale?.(params)} />
      ) : (
        <>
          <Box sx={{ position: "relative", flex: 1, minHeight: 0, overflowY: "auto", p: "12px", display: "flex", flexDirection: "column", gap: "10px", "& > *": { flexShrink: 0 } }}>
            {onBillDateChange && billDate !== null && (
              <BillDateControl value={billDate} onChange={onBillDateChange} onApplyToLines={onApplyBillDateToLines} hasLines={cartItems.length > 0} />
            )}

            <Box data-testid="bill-sum" sx={{ borderRadius: "14px", bgcolor: "surface.muted", p: "12px 14px", display: "flex", flexDirection: "column", gap: "2px" }}>
              {isMixed ? (
                <>
                  <SumRow testId="mixed-row-rent" label={t("retail.pos.groupRent")} value={`Rs. ${money(rentalSubTotal)}`} />
                  <SumRow testId="mixed-row-items" label={t("retail.pos.groupItems")} value={`Rs. ${money(saleSubTotal)}`} />
                </>
              ) : (
                mixedOrFee && <SumRow testId="checkout-subtotal" label={t("common.subtotal")} value={money(subTotal)} />
              )}
              {fees.transport > 0 && <SumRow label={t("invoices.transport")} value={`+${money(fees.transport)}`} />}
              {fees.discount > 0 && <SumRow label={t("common.discount")} value={`−${money(fees.discount)}`} />}
              {hardware > 0 && <SumRow testId="checkout-hardware" label={t("invoices.hardware.short")} value={`+${money(hardware)}`} />}
              <SumRow big testId="checkout-total" label={t("invoices.newBill.total")} value={money(grandTotal)} />
              {/* Always there once something is picked, so the notes below never move under a finger. */}
              {(cartItems.length > 0 || fees.advance > 0) && (
                <>
                  <SumRow label={t("invoices.newBill.paidNow")} value={money(fees.advance)} colour={fees.advance > 0 ? GREEN : undefined} />
                  <SumRow testId="checkout-balance" label={t("invoices.newBill.leftToPay")} value={money(balanceDue)} colour={balanceDue > 0 ? RED : GREEN} />
                </>
              )}
            </Box>

            <FeeTiles
              transport={fees.transport}
              discount={fees.discount}
              onChange={(field, value) => handleFeeChange(field, String(value))}
              reason={discountReason}
              onReasonChange={(r) => setFees((prev: any) => ({ ...prev, discount_reason: r }))}
              reasonMissing={discountNeedsReason}
            />

            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, minHeight: 44 }}>
              <Typography sx={{ fontSize: 15, fontWeight: 800 }}>
                {isMixed ? t("retail.pos.itemsPlusDeposit") : t("invoices.newBill.paidNow")}
              </Typography>
              {wallet > 0 && (
                <ButtonBase
                  aria-pressed={walletUsed}
                  onClick={handleApplyWallet}
                  sx={{ display: "flex", gap: "7px", minHeight: 44, px: "8px", borderRadius: "10px", fontSize: 14, fontWeight: 700, color: GREEN, bgcolor: walletUsed ? "surface.muted" : "transparent", ...NUM, ...focusRing }}
                >
                  <Icon name="wallet" size={20} />
                  {t("invoices.newBill.wallet")} {money(wallet)}
                </ButtonBase>
              )}
            </Box>
            {/* The box and the notes are for money handed over: with the wallet chosen they start afresh,
                so wallet money is never turned into cash by adding to it. */}
            <MoneyInput
              label={isMixed ? t("retail.pos.itemsPlusDeposit") : t("invoices.newBill.paidNow")}
              value={walletUsed ? 0 : fees.advance}
              all={grandTotal}
              onChange={(v) => handleFeeChange("advance", String(v))}
            />
            <NoteButtons onAdd={(n) => handleFeeChange("advance", String((walletUsed ? 0 : Number(fees.advance) || 0) + n))} />
            {fees.advance > 0 && !walletUsed && (
              <PaymentTiles
                label={t("invoices.PosCheckoutPanel.advancePaidBy")}
                value={fees.advance_payment_method || "Cash"}
                onChange={(m) => setFees((prev: any) => ({ ...prev, advance_payment_method: m }))}
              />
            )}

            {keepsIds && (
            <>
            <Typography sx={{ fontSize: 15, fontWeight: 800 }}>{t("invoices.newBill.kept")}</Typography>
            <Box role="group" aria-label={t("invoices.VisualPanel.doc.sectionTitle")} sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "7px" }}>
              {DOCUMENTS.map((d) => (
                <PickTile key={d.type} testId={`doc-tile-${d.type}`} pressed={heldDocumentType === d.type} disabled={isSubmitting} onClick={() => setHeldDocumentType(heldDocumentType === d.type ? null : d.type)}>
                  <Icon name={d.icon} size={25} />
                  {t(d.label)}
                </PickTile>
              ))}
            </Box>
            </>
            )}

            <SeasonPart of={season?.BillScene} items={billItems} isGiving={isSubmitting} />
          </Box>

          <Box sx={{ flexShrink: 0, p: "12px", borderTop: "1px solid", borderColor: "divider", display: "flex", gap: "8px", bgcolor: "background.paper" }}>
            {cartItems.length > 0 && onPrintEstimate && (
              <Tooltip title={t("invoices.newBill.priceSlip")}>
                <span>
                  <IconButton aria-label={t("invoices.newBill.priceSlip")} disabled={!selectedCustomer} onClick={onPrintEstimate} sx={{ width: 52, height: 62, border: "1px solid", borderColor: "divider", borderRadius: "10px" }}>
                    <Icon name="print" size={23} />
                  </IconButton>
                </span>
              </Tooltip>
            )}
            <Tooltip title={blocked?.reason ?? ""}>
              <Box sx={{ display: "flex", flex: 1, minWidth: 0 }}>
                <BigAction
                  data-testid="give-button"
                  disabled={isSubmitting}
                  aria-disabled={!canDispatch || undefined}
                  aria-describedby={blocked ? "give-blocked-reason" : undefined}
                  icons={canDispatch ? [<Icon key="what" name="what" size={30} />, <LetterFace key="face" name={customerName} seed={selectedCustomer?.customer_id} size={34} />] : []}
                  label={isSubmitting ? t("invoices.PosCheckoutPanel.processing") : blocked ? `${blocked.word}` : t("invoices.newBill.give")}
                  tone={canDispatch ? "primary" : "soft"}
                  onClick={() => {
                    if (canDispatch) onConfirmDispatch();
                    else if (blocked) {
                      setAnnounced(blocked.reason);
                      onBlocked?.(blocked.column, blocked.reason);
                    }
                  }}
                  sx={canDispatch ? undefined : { color: "text.secondary" }}
                />
              </Box>
            </Tooltip>
            {blocked && <Box id="give-blocked-reason" sx={HIDDEN}>{blocked.reason}</Box>}
            <Box role="status" aria-live="assertive" sx={HIDDEN}>{announced}</Box>
          </Box>
        </>
      )}
    </Box>
  );
}
