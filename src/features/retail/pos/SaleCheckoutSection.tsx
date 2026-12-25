import { useEffect, useState } from "react";
import { Box, TextField, Tooltip, Typography } from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { useTranslation } from "react-i18next";
import { formatCombo, useShortcut } from "@/components/command/shortcuts";
import { usePosCartStore, selectSaleLines, selectSaleSubtotal } from "@/features/invoices/store/posCartStore";
import { BigAction, Icon, MoneyInput, NoteButtons, PaymentTiles } from "@/components/ui/pictures";
import { FeeTiles, GREEN, money, PickTile, RED, SumRow, WARN } from "@/features/invoices/components/newBill/shared";
import type { PaymentMethod } from "@/features/invoices/lib/paymentMethods";
import { BillDateControl } from "@/features/invoices/components/BillDateControl";
import { useApproval } from "../approval/useApproval";
import { useRetailPermissions } from "../catalog/useRetailCatalog";
import { useRetailSettings } from "../hooks/useRetailSettings";
import { computeDiscountPct, round2 } from "./posPricing";
import { isReasonValid } from "@/components/ui/ReasonChips";

export interface SaleSubmitParams {
  paymentAmount: number;
  paymentMethod: PaymentMethod;
  isCredit: boolean;
  /** What the customer handed over, when more than the total (the receipt shows the change). */
  tendered?: number;
}

interface Props {
  isSubmitting: boolean;
  billDate?: string | null;
  onBillDateChange?: (value: string | null) => void;
  onSellAndPrint: (params: SaleSubmitParams) => void;
}

export function SaleCheckoutSection({ isSubmitting, billDate = null, onBillDateChange, onSellAndPrint }: Props) {
  const { t } = useTranslation();
  const { settings } = useRetailSettings();
  const { canDiscount } = useRetailPermissions();
  const { request } = useApproval();

  const selectedCustomer = usePosCartStore((s) => s.selectedCustomer);
  const lines = usePosCartStore((s) => s.lines);
  const fees = usePosCartStore((s) => s.fees);
  const setFees = usePosCartStore((s) => s.setFees);
  const jobSite = usePosCartStore((s) => s.jobSite);
  const setJobSite = usePosCartStore((s) => s.setJobSite);
  const customerPo = usePosCartStore((s) => s.customerPo);
  const setCustomerPo = usePosCartStore((s) => s.setCustomerPo);
  const billDiscountApprovalToken = usePosCartStore((s) => s.billDiscountApprovalToken);
  const setBillDiscountApprovalToken = usePosCartStore((s) => s.setBillDiscountApprovalToken);

  const saleLines = selectSaleLines(lines);
  const subTotal = selectSaleSubtotal(lines);
  const transport = Number(fees.transport) || 0;
  const discount = Number(fees.discount) || 0;
  const grandTotal = Math.max(0, round2(subTotal + transport - discount));

  const isWalkIn = Boolean(selectedCustomer?.is_walk_in);
  const [payMode, setPayMode] = useState<"pay_now" | "credit">("pay_now");
  const [paymentStr, setPaymentStr] = useState(() => String(grandTotal));
  const [paymentDirty, setPaymentDirty] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>("Cash");

  // Walk-in customers can never leave an unpaid credit balance.
  useEffect(() => {
    if (isWalkIn && payMode === "credit") {
      setPayMode("pay_now");
      setPaymentDirty(false);
    }
  }, [isWalkIn, payMode]);

  // Payment starts at total (D13) and tracks changes until cashier switches to Credit and edits manually.
  useEffect(() => {
    if (payMode === "pay_now" && !paymentDirty) {
      setPaymentStr(String(grandTotal));
    }
  }, [grandTotal, payMode, paymentDirty]);

  const enteredPayment = Number(paymentStr);
  const cleanPayment = Number.isFinite(enteredPayment) && enteredPayment >= 0 ? enteredPayment : 0;
  const changeDue = payMode === "pay_now" && cleanPayment > grandTotal ? round2(cleanPayment - grandTotal) : 0;
  const effectivePayment = payMode === "pay_now" ? Math.min(cleanPayment, grandTotal) : Math.min(cleanPayment, grandTotal);
  const remaining = Math.max(0, round2(grandTotal - effectivePayment));

  const hasOutOfStock = saleLines.some((l) => l.out_of_stock);
  const missingSerials = saleLines.some((l) => l.tracking === "serial" && (l.serials?.length ?? 0) !== Math.max(1, Math.round(l.base_qty)));
  const walkInShort = isWalkIn && cleanPayment + 0.005 < grandTotal;
  const discountNeedsReason = discount > 0 && !isReasonValid(fees.discount_reason ?? null, true);
  const canSell =
    Boolean(selectedCustomer) &&
    saleLines.length > 0 &&
    !isSubmitting &&
    !hasOutOfStock &&
    !missingSerials &&
    !walkInShort &&
    !discountNeedsReason;

  const billDiscPct = computeDiscountPct(1, Math.max(0, subTotal + transport), discount);
  const needsBillDiscountApproval =
    discount > 0 &&
    !billDiscountApprovalToken &&
    ((!canDiscount && (settings.exceptions?.discount_over_limit ?? "approve") !== "off") ||
      (billDiscPct > (settings.discountLimitPct ?? 10) && (settings.exceptions?.discount_over_limit ?? "approve") === "approve"));

  const triggerSell = async () => {
    if (!canSell) return;
    if (needsBillDiscountApproval) {
      const grant = await request({
        type: "discount_over_limit",
        summary: `Bill discount −Rs ${discount.toLocaleString()} (${billDiscPct}%)`,
        context: {
          discount,
          discount_pct: billDiscPct,
          limit_pct: settings.discountLimitPct ?? 10,
        },
        amount_impact: -discount,
      });
      if (!grant) return;
      setBillDiscountApprovalToken(grant.approval_token);
    }

    onSellAndPrint({
      paymentAmount: payMode === "pay_now" ? grandTotal : effectivePayment,
      paymentMethod: method,
      isCredit: !isWalkIn && payMode === "credit" && effectivePayment + 0.005 < grandTotal,
      ...(changeDue > 0 ? { tendered: cleanPayment } : {}),
    });
  };

  useShortcut("sell-print", () => void triggerSell(), canSell);

  const setFee = (field: "transport" | "discount", value: number) => {
    if (field === "discount") setBillDiscountApprovalToken(null);
    setFees((prev: any) => ({ ...prev, [field]: value }));
  };
  const toggle = (mode: "pay_now" | "credit") => {
    setPayMode(mode);
    setPaymentDirty(false);
    setPaymentStr(mode === "pay_now" ? String(grandTotal) : "0");
  };
  const note = { fontSize: 13, fontWeight: 700, textAlign: "center", mb: 1 } as const;

  return (
    <>
      <Box sx={{ position: "relative", flexGrow: 1, minHeight: 0, overflowY: "auto", p: "12px", display: "flex", flexDirection: "column", gap: "10px", "& > *": { flexShrink: 0 } }}>
        {onBillDateChange && billDate !== null && (
          <BillDateControl value={billDate} onChange={onBillDateChange} hasLines={saleLines.length > 0} />
        )}

        <Box sx={{ borderRadius: "14px", bgcolor: "surface.muted", p: "12px 14px", display: "flex", flexDirection: "column", gap: "2px" }}>
          {(transport > 0 || discount > 0) && <SumRow label={t("retail.pos.itemsSubtotal")} value={money(subTotal)} />}
          {transport > 0 && <SumRow label={t("invoices.transport")} value={`+${money(transport)}`} />}
          {discount > 0 && <SumRow label={t("common.discount")} value={`−${money(discount)}`} />}
          <SumRow big testId="checkout-total" label={t("invoices.newBill.total")} value={money(grandTotal)} />
          <SumRow
            label={changeDue > 0 ? t("retail.pos.changeDue") : t("invoices.newBill.leftToPay")}
            value={money(changeDue > 0 ? changeDue : remaining)}
            colour={changeDue > 0 ? WARN : remaining > 0 ? RED : GREEN}
          />
        </Box>

        <FeeTiles
          transport={transport}
          discount={discount}
          onChange={setFee}
          reason={fees.discount_reason ?? null}
          onReasonChange={(r) => setFees((prev: any) => ({ ...prev, discount_reason: r }))}
          reasonMissing={discountNeedsReason}
          discountNote={billDiscountApprovalToken ? <LockOutlinedIcon sx={{ fontSize: 16, color: WARN }} /> : undefined}
        />

        {/* Job / site & PO no. (D20) */}
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
          <TextField size="small" label={t("retail.pos.jobSite")} value={jobSite} onChange={(e) => setJobSite(e.target.value)} />
          <TextField size="small" label={t("retail.pos.poNo")} value={customerPo} onChange={(e) => setCustomerPo(e.target.value)} />
        </Box>

        {/* Pay now vs Credit (hidden for Walk-in customers) */}
        {selectedCustomer && !isWalkIn && (
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            <PickTile pressed={payMode === "pay_now"} onClick={() => toggle("pay_now")}>{t("retail.pos.payNow")}</PickTile>
            <PickTile pressed={payMode === "credit"} onClick={() => toggle("credit")}>{t("retail.pos.creditBtn")}</PickTile>
          </Box>
        )}

        <Typography sx={{ fontSize: 15, fontWeight: 800 }}>{t("retail.pos.paymentAmount")}</Typography>
        <MoneyInput
          label={t("retail.pos.paymentAmount")}
          value={cleanPayment}
          all={grandTotal}
          onChange={(v) => {
            setPaymentDirty(true);
            setPaymentStr(String(v));
          }}
        />
        <NoteButtons
          onAdd={(n) => {
            setPaymentDirty(true);
            setPaymentStr(String(cleanPayment + n));
          }}
        />
        {walkInShort && <Typography sx={{ fontSize: 13, fontWeight: 700, color: RED }}>{t("retail.pos.walkInMustPayFull")}</Typography>}

        <PaymentTiles label={t("invoices.PosCheckoutPanel.advancePaidBy")} value={method} onChange={setMethod} />
      </Box>

      <Box sx={{ flexShrink: 0, p: "12px", borderTop: "1px solid", borderColor: "divider" }}>
        {!selectedCustomer && <Typography sx={{ ...note, color: "text.secondary" }}>{t("retail.pos.pickCustomerOrWalkIn")}</Typography>}
        {hasOutOfStock && <Typography sx={{ ...note, color: RED }}>{t("retail.pos.resolveStockFirst")}</Typography>}
        {missingSerials && <Typography sx={{ ...note, color: WARN }}>{t("retail.pos.selectSerialsFirst")}</Typography>}
        <Tooltip title={`${t("retail.pos.sellAndPrint")} (${formatCombo("F9")})`}>
          <Box sx={{ display: "flex" }}>
            <BigAction
              icons={[<Icon key="print" name="print" size={28} />]}
              disabled={!canSell}
              onClick={() => void triggerSell()}
              label={isSubmitting ? t("invoices.PosCheckoutPanel.processing") : t("retail.pos.sellAndPrint")}
            />
          </Box>
        </Tooltip>
      </Box>
    </>
  );
}
