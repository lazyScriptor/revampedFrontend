import {
  Box,
  Button,
  ButtonBase,
  CircularProgress,
  InputAdornment,
  TextField,
  Typography,
  alpha,
  useTheme,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { ReasonChips, isReasonValid } from "@/components/ui/ReasonChips";
import type { ReasonValue } from "@/features/activity/types";
import type { PaymentMethod } from "../../lib/paymentMethods";
import { PaymentMethodTiles } from "./PaymentMethodTiles";

const MONO = "'JetBrains Mono', monospace";
const NUM = { fontFamily: MONO, fontVariantNumeric: "tabular-nums" } as const;

export type PaymentMode = "collect" | "refund";

/** Clear inline SVG icon: arrow moving INTO a wallet (Collect / money in). */
function MoneyInIcon({ color }: { color: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden style={{ flexShrink: 0 }}>
      <rect x="3" y="8" width="18" height="12" rx="3" stroke={color} strokeWidth="1.9" />
      <path d="M16 14h5" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="17" cy="14" r="1.2" fill={color} />
      <path d="M12 2.5v8.5m0 0-3-3m3 3 3-3" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Clear inline SVG icon: arrow moving OUT OF a wallet (Refund / money out). */
function MoneyOutIcon({ color }: { color: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden style={{ flexShrink: 0 }}>
      <rect x="3" y="8" width="18" height="12" rx="3" stroke={color} strokeWidth="1.9" />
      <path d="M16 14h5" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="17" cy="14" r="1.2" fill={color} />
      <path d="M12 11V2.5m0 0-3 3m3-3 3 3" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface CollectRefundCardProps {
  mode: PaymentMode;
  onModeChange: (next: PaymentMode) => void;
  paid: number;
  amount: string;
  onAmountChange: (v: string) => void;
  suggested: number;
  method: PaymentMethod;
  onMethodChange: (m: PaymentMethod) => void;
  paymentDate: string;
  todayStr: string;
  onPaymentDateChange: (ymd: string) => void;
  paymentTime: string;
  onPaymentTimeChange: (hhmm: string) => void;
  paymentReason: ReasonValue | null;
  onPaymentReasonChange: (r: ReasonValue | null) => void;
  isPaymentFuture: boolean;
  paymentNeedsReason: boolean;
  isPending: boolean;
  onSubmit: () => void;
}

const rs = (n: number) => `Rs. ${Number(n || 0).toLocaleString()}`;

/**
 * Collect vs Refund card — visually unmistakable:
 * - Collect = theme success (green), money-into-wallet icon, "Take Rs ..."
 * - Refund  = theme error (red), money-out-of-wallet icon, "Give back Rs ..."
 */
export function CollectRefundCard({
  mode,
  onModeChange,
  paid,
  amount,
  onAmountChange,
  suggested,
  method,
  onMethodChange,
  paymentDate,
  todayStr,
  onPaymentDateChange,
  paymentTime,
  onPaymentTimeChange,
  paymentReason,
  onPaymentReasonChange,
  isPaymentFuture,
  paymentNeedsReason,
  isPending,
  onSubmit,
}: CollectRefundCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();

  const isRefund = mode === "refund";
  const modeColor = isRefund ? theme.palette.error.main : theme.palette.success.main;
  const modeInk = isRefund ? theme.palette.error.dark : theme.palette.success.dark;
  const cardTint = alpha(modeColor, theme.palette.mode === "dark" ? 0.12 : 0.05);
  const borderTint = alpha(modeColor, 0.35);

  const numericAmount = Number(amount) || 0;
  const canSubmit =
    !isPending &&
    numericAmount > 0 &&
    !isPaymentFuture &&
    (!paymentNeedsReason || isReasonValid(paymentReason, true));

  return (
    <Box
      data-testid="collect-refund-card"
      data-mode={mode}
      sx={{
        border: `1.5px solid ${borderTint}`,
        borderRadius: "12px",
        bgcolor: cardTint,
        p: 1.75,
        display: "flex",
        flexDirection: "column",
        gap: 1.25,
        transition: "border-color 180ms, background-color 180ms",
      }}
    >
      {/* Mode selector: two unmistakably different buttons */}
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
        <ButtonBase
          type="button"
          aria-pressed={!isRefund}
          data-testid="mode-btn-collect"
          onClick={() => onModeChange("collect")}
          sx={{
            minHeight: 52,
            px: 1.25,
            py: 0.75,
            borderRadius: "10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 0.75,
            border: !isRefund ? `2px solid ${theme.palette.success.main}` : `1px solid ${theme.palette.divider}`,
            bgcolor: !isRefund
              ? alpha(theme.palette.success.main, theme.palette.mode === "dark" ? 0.24 : 0.14)
              : "background.paper",
            color: !isRefund ? theme.palette.success.dark : "text.secondary",
            transition: "border-color 150ms, background-color 150ms",
          }}
        >
          <MoneyInIcon color={!isRefund ? theme.palette.success.dark : theme.palette.text.secondary} />
          <Typography component="span" sx={{ fontSize: "14px", fontWeight: 700, lineHeight: 1.3 }}>
            {t("orders.collect")}
          </Typography>
        </ButtonBase>

        <ButtonBase
          type="button"
          aria-pressed={isRefund}
          disabled={paid <= 0}
          data-testid="mode-btn-refund"
          onClick={() => onModeChange("refund")}
          sx={{
            minHeight: 52,
            px: 1.25,
            py: 0.75,
            borderRadius: "10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 0.75,
            border: isRefund ? `2px solid ${theme.palette.error.main}` : `1px solid ${theme.palette.divider}`,
            bgcolor: isRefund
              ? alpha(theme.palette.error.main, theme.palette.mode === "dark" ? 0.24 : 0.14)
              : "background.paper",
            color: paid <= 0 ? "text.disabled" : isRefund ? theme.palette.error.dark : "text.secondary",
            opacity: paid <= 0 ? 0.5 : 1,
            transition: "border-color 150ms, background-color 150ms",
          }}
        >
          <MoneyOutIcon color={isRefund ? theme.palette.error.dark : theme.palette.text.secondary} />
          <Typography component="span" sx={{ fontSize: "14px", fontWeight: 700, lineHeight: 1.3 }}>
            {t("invoices.ManageInvoiceViews.refund")}
          </Typography>
        </ButtonBase>
      </Box>

      {/* Directional clarity hint */}
      <Typography sx={{ fontSize: "13px", fontWeight: 600, color: modeInk, lineHeight: 1.35 }}>
        {isRefund ? t("invoices.VisualPanel.moneyOutHint") : t("invoices.VisualPanel.moneyInHint")}
      </Typography>

      {/* Amount input + quick fill */}
      <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="0"
          value={amount}
          onChange={(e) => onAmountChange(e.target.value.replace(/[^0-9.]/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && canSubmit && onSubmit()}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Typography component="span" sx={{ fontWeight: 700, color: modeInk, ...NUM }}>
                    Rs.
                  </Typography>
                </InputAdornment>
              ),
              endAdornment:
                suggested > 0 ? (
                  <InputAdornment position="end">
                    <Button
                      size="small"
                      variant="outlined"
                      color={isRefund ? "error" : "success"}
                      onClick={() => onAmountChange(String(suggested))}
                      sx={{
                        minHeight: 34,
                        px: 1.25,
                        borderRadius: "8px",
                        fontWeight: 700,
                        fontSize: "12.5px",
                        textTransform: "none",
                        whiteSpace: "nowrap",
                        ...NUM,
                      }}
                    >
                      {t("invoices.FinancialPanel.fill", { amount: rs(suggested) })}
                    </Button>
                  </InputAdornment>
                ) : undefined,
            },
            htmlInput: {
              inputMode: "decimal",
              "aria-label": t("invoices.FinancialPanel.amount"),
              style: { ...NUM, fontWeight: 700, fontSize: "18px" },
            },
          }}
        />
      </Box>

      {/* Payment method icon tiles */}
      <PaymentMethodTiles
        value={method}
        onChange={onMethodChange}
        label={t("invoices.PosCheckoutPanel.advancePaidBy")}
        accent={isRefund ? "error" : "success"}
      />

      {/* Payment date & optional time (when date != today, time field appears beside it) */}
      {!isRefund && (
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <TextField
            type="date"
            size="small"
            label={t("reasons.paymentDate")}
            value={paymentDate}
            onChange={(e) => {
              if (e.target.value) onPaymentDateChange(e.target.value);
            }}
            error={isPaymentFuture}
            helperText={isPaymentFuture ? t("reasons.futureDateBlocked") : undefined}
            sx={{ flex: "1 1 150px" }}
            slotProps={{
              htmlInput: {
                max: todayStr,
                "aria-label": t("reasons.paymentDate"),
                style: NUM,
              },
            }}
          />
          {paymentDate !== todayStr && (
            <TextField
              type="time"
              size="small"
              label={t("reasons.paymentTime")}
              value={paymentTime}
              onChange={(e) => {
                if (e.target.value) onPaymentTimeChange(e.target.value);
              }}
              sx={{ width: 132, flexShrink: 0 }}
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { step: 60, "aria-label": t("reasons.paymentTime"), style: NUM },
              }}
            />
          )}
        </Box>
      )}

      {/* Required reason chips for refund or backdated payment */}
      {paymentNeedsReason && (
        <ReasonChips
          list={isRefund ? "refund" : "backdate"}
          value={paymentReason}
          onChange={onPaymentReasonChange}
          required
          error={!isReasonValid(paymentReason, true)}
        />
      )}

      {/* Explicit confirm button */}
      <Button
        fullWidth
        variant="contained"
        disableElevation
        onClick={onSubmit}
        disabled={!canSubmit}
        color={isRefund ? "error" : "success"}
        startIcon={
          isPending ? (
            <CircularProgress size={18} color="inherit" />
          ) : isRefund ? (
            <MoneyOutIcon color={canSubmit ? "#ffffff" : theme.palette.action.disabled} />
          ) : (
            <MoneyInIcon color={canSubmit ? "#ffffff" : theme.palette.action.disabled} />
          )
        }
        data-testid="payment-confirm-btn"
        sx={{
          minHeight: 48,
          borderRadius: "10px",
          fontSize: "15px",
          fontWeight: 700,
          textTransform: "none",
          ...NUM,
        }}
      >
        {isRefund
          ? t("invoices.VisualPanel.giveBackAmount", { amount: rs(numericAmount) })
          : t("invoices.VisualPanel.takeAmount", { amount: rs(numericAmount) })}
      </Button>
    </Box>
  );
}
