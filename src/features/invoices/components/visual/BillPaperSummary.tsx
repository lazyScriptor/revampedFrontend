import { useEffect, useRef, useState, type ReactNode } from "react";
import { Box, Button, ButtonBase, InputAdornment, TextField, Typography, alpha, useTheme } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import UndoOutlinedIcon from "@mui/icons-material/UndoOutlined";
import { useTranslation } from "react-i18next";
import { useReducedMotion } from "@/features/settlement/hooks/useSettlementHooks";
import { PAID_FILL_ALPHA } from "@/features/settlement/components/paper/BillPaper";
import { AnimatedAmount } from "./AnimatedAmount";

const MONO = "'JetBrains Mono', monospace";
const EASE = "cubic-bezier(.22,.8,.3,1)";

const drift = keyframes`to { transform: translateX(-50%); }`;
const stampIn = keyframes`
  from { opacity: 0; transform: rotate(-8deg) scale(1.45); }
  to { opacity: 0.92; transform: rotate(-8deg) scale(1); }
`;

export type HighlightSegment = "rent" | "items" | "transport" | "discount" | "late" | "payment" | "refund" | null;

export interface FeeEditorConfig {
  field: "transport" | "discount";
  value: number;
  draft: string;
  onDraftChange: (v: string) => void;
  onSave?: () => void;
  onCancel?: () => void;
  saving?: boolean;
  saveDisabled?: boolean;
  quickAmounts?: number[];
  extraContent?: ReactNode;
}

interface BillPaperSummaryProps {
  /** Base rental subtotal (or full subtotal for non-mixed). */
  subTotal: number;
  mixed?: boolean;
  rent?: number;
  items?: number;
  /** Optional item count label for checkout subtotal (e.g. "Subtotal (2 items)"). */
  subtotalLabel?: string;
  returned?: number;
  transport: number;
  discount: number;
  discountReasonText?: string | null;
  lateFees?: number;
  total: number;
  paid: number;
  balanceState: "owes" | "refund" | "settled";
  balanceAmount: number;
  balanceLabel: string;
  /** Optional bill header label, e.g. "INV-42". */
  billNumber?: string;
  /** Shows the "Completed" stamp on the paper. */
  completed?: boolean;
  /** Triggers stamp entrance animation right after clicking Complete. */
  justCompleted?: boolean;
  /** Segment highlighted by tapping an inline ledger row. */
  highlighted?: HighlightSegment;
  /** Inline editor support for Transport and Discount rows. */
  editable?: boolean;
  editingField?: "transport" | "discount" | null;
  onStartEdit?: (field: "transport" | "discount") => void;
  feeEditor?: FeeEditorConfig | null;
  /** Optional discount hint shown when discount === 0 and editable. */
  discountHint?: string | null;
  /** Optional inline content rendered at the bottom of the money paper (e.g. InlineMoneyLedger). */
  footer?: ReactNode;
  /** Optional testid for the grand total figure (e.g. "checkout-total"). */
  totalTestId?: string;
  /** Optional testid for the balance hero figure (e.g. "money-hero"). */
  balanceTestId?: string;
}

const share = (part: number, whole: number) => (whole > 0 ? Math.max(0, Math.min(1, part / whole)) : 0);

/**
 * Visual vertical "bill paper" summary shared by New Rental (Checkout) and Manage Bill.
 * Features:
 * - Liquid water fill rising from the bottom (primary while partial, green when settled, wave ONLY while moving)
 * - Proportional stacked segment bar (Rent + Items + Transport + Late fees, with Discount shown as a green bite)
 * - Icon + label + animated figure rows, tappable Transport & Discount editors
 * - Largest figure = Balance / Still to pay (red owing, green + tick settled, amber refund)
 */
export function BillPaperSummary({
  subTotal,
  mixed = false,
  rent = 0,
  items = 0,
  subtotalLabel,
  returned = 0,
  transport,
  discount,
  discountReasonText,
  lateFees = 0,
  total,
  paid,
  balanceState,
  balanceAmount,
  balanceLabel,
  billNumber,
  completed = false,
  justCompleted = false,
  highlighted = null,
  editable = false,
  editingField = null,
  onStartEdit,
  feeEditor = null,
  discountHint,
  footer,
  totalTestId,
  balanceTestId,
}: BillPaperSummaryProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const reduced = useReducedMotion();
  const dark = theme.palette.mode === "dark";

  const isSettled = balanceState === "settled" && total > 0;
  const fillLevel = total > 0 ? share(Math.max(0, paid), total) : 0;

  // Wave appears ONLY while fillLevel is actively changing, then stops completely.
  const [moving, setMoving] = useState(false);
  const lastLevelRef = useRef(fillLevel);
  useEffect(() => {
    if (Math.abs(lastLevelRef.current - fillLevel) < 0.001) return;
    lastLevelRef.current = fillLevel;
    if (reduced) return;
    setMoving(true);
    const id = setTimeout(() => setMoving(false), 900);
    return () => clearTimeout(id);
  }, [fillLevel, reduced]);

  const waterBg = alpha(theme.palette.primary.main, dark ? 0.24 : 0.16);
  const settledBg = alpha(theme.palette.success.main, dark ? 0.28 : PAID_FILL_ALPHA);
  const fillColor = isSettled ? settledBg : waterBg;
  const border = (theme.palette as any).border?.subtle || theme.palette.divider;

  const balanceColor =
    balanceState === "owes"
      ? theme.palette.error.main
      : balanceState === "refund"
        ? theme.palette.warning.dark
        : theme.palette.success.dark;

  const rentPart = mixed ? Math.max(0, rent) : Math.max(0, subTotal);
  const itemsPart = mixed ? Math.max(0, items) : 0;
  const transportPart = Math.max(0, transport);
  const latePart = Math.max(0, lateFees);
  const discountPart = Math.max(0, discount);
  const gross = rentPart + itemsPart + transportPart + latePart;
  const safeGross = Math.max(1, gross);

  const segments = [
    ...(rentPart > 0
      ? [{ key: "rent" as const, label: mixed ? t("retail.pos.groupRent") : t("invoices.VisualPanel.compRent"), amount: rentPart, color: theme.palette.primary.main }]
      : []),
    ...(itemsPart > 0
      ? [{ key: "items" as const, label: t("retail.pos.groupItems"), amount: itemsPart, color: theme.palette.info.main }]
      : []),
    ...(transportPart > 0
      ? [{ key: "transport" as const, label: t("invoices.transport"), amount: transportPart, color: theme.palette.text.secondary }]
      : []),
    ...(latePart > 0
      ? [{ key: "late" as const, label: t("invoices.VisualPanel.compLate"), amount: latePart, color: theme.palette.error.main }]
      : []),
  ];
  const discountPct = Math.min(45, (discountPart / safeGross) * 100);
  const paidBarColor = isSettled || balanceState === "refund" ? theme.palette.success.main : theme.palette.primary.main;
  const paidPctDisplay = total > 0 ? Math.round(fillLevel * 100) : 0;
  const rsShort = (n: number) => `Rs. ${Math.max(0, Number(n || 0)).toLocaleString()}`;

  const highlightSx = (seg: HighlightSegment) =>
    highlighted && highlighted === seg
      ? {
          bgcolor: alpha(theme.palette.primary.main, dark ? 0.22 : 0.14),
          boxShadow: `inset 0 0 0 1.5px ${theme.palette.primary.main}`,
          borderRadius: "8px",
          px: 0.75,
          mx: -0.75,
        }
      : {};

  const renderInlineEditor = (cfg: FeeEditorConfig) => {
    const isDiscount = cfg.field === "discount";
    const fieldLabel = isDiscount ? t("common.discount") : t("invoices.transport");
    return (
      <Box
        data-testid={`fee-editor-${cfg.field}`}
        sx={{
          p: 1.25,
          my: 0.5,
          borderRadius: "10px",
          border: `1.5px solid ${theme.palette.primary.main}`,
          bgcolor: "background.paper",
          display: "flex",
          flexDirection: "column",
          gap: 1,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
          <TextField
            autoFocus
            size="small"
            label={fieldLabel}
            value={cfg.draft}
            onChange={(e) => cfg.onDraftChange(e.target.value.replace(/[^0-9.]/g, ""))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && cfg.onSave && !cfg.saveDisabled) cfg.onSave();
              if (e.key === "Escape") cfg.onCancel?.();
            }}
            slotProps={{
              input: {
                startAdornment: <InputAdornment position="start">Rs.</InputAdornment>,
              },
              htmlInput: {
                inputMode: "decimal",
                "aria-label": fieldLabel,
                style: { fontFamily: MONO, fontVariantNumeric: "tabular-nums", fontWeight: 700 },
              },
            }}
            sx={{ flex: 1 }}
          />
          {cfg.onCancel && (
            <Button
              size="small"
              color="inherit"
              onClick={cfg.onCancel}
              sx={{ minHeight: 44, minWidth: 44, textTransform: "none", fontWeight: 600 }}
            >
              {t("common.cancel")}
            </Button>
          )}
          {cfg.onSave && (
            <Button
              size="small"
              variant="contained"
              disableElevation
              onClick={cfg.onSave}
              disabled={cfg.saving || cfg.saveDisabled}
              sx={{ minHeight: 44, textTransform: "none", fontWeight: 700 }}
            >
              {t("common.save")}
            </Button>
          )}
        </Box>

        {cfg.quickAmounts && cfg.quickAmounts.length > 0 && (
          <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap" }}>
            {cfg.quickAmounts.map((amt) => (
              <Button
                key={amt}
                size="small"
                variant="outlined"
                onClick={() => cfg.onDraftChange(String(amt))}
                sx={{
                  minHeight: 36,
                  px: 1.25,
                  borderRadius: "8px",
                  fontFamily: MONO,
                  fontVariantNumeric: "tabular-nums",
                  fontSize: "13px",
                  fontWeight: 600,
                }}
              >
                {amt === 0 ? "Rs. 0" : `Rs. ${amt.toLocaleString()}`}
              </Button>
            ))}
          </Box>
        )}

        {cfg.extraContent}
      </Box>
    );
  };

  const renderTappableRow = (
    field: "transport" | "discount",
    label: string,
    amount: number,
    sign: "+" | "−",
    icon: ReactNode,
    toneColor?: string,
  ) => {
    if (editingField === field && feeEditor && feeEditor.field === field) {
      return renderInlineEditor(feeEditor);
    }

    const rowHighlighted = highlightSx(field);
    if (!editable || !onStartEdit) {
      return (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            minHeight: 34,
            transition: "background-color 180ms",
            ...rowHighlighted,
          }}
        >
          <Box component="span" sx={{ display: "inline-flex", color: toneColor || "text.secondary", flexShrink: 0 }}>
            {icon}
          </Box>
          <Typography sx={{ flex: 1, fontSize: "14px", fontWeight: 600, color: "text.secondary" }}>
            {label}
          </Typography>
          <Box sx={{ fontSize: "14px", fontWeight: 600, color: toneColor || "text.primary" }}>
            <AnimatedAmount value={amount} sign={sign} decreaseIsGood={field === "discount"} />
          </Box>
        </Box>
      );
    }

    return (
      <ButtonBase
        type="button"
        onClick={() => onStartEdit(field)}
        aria-label={`${t("common.edit")} ${label}`}
        data-testid={`edit-row-${field}`}
        sx={{
          alignSelf: "stretch",
          display: "flex",
          alignItems: "center",
          gap: 1,
          minHeight: 44,
          px: 1,
          mx: -1,
          borderRadius: "8px",
          textAlign: "left",
          transition: "background-color 150ms",
          "&:hover": {
            bgcolor: alpha(theme.palette.primary.main, 0.08),
          },
          ...rowHighlighted,
        }}
      >
        <Box component="span" sx={{ display: "inline-flex", color: toneColor || "text.secondary", flexShrink: 0 }}>
          {icon}
        </Box>
        <Typography component="span" sx={{ flex: 1, fontSize: "14px", fontWeight: 600, color: "text.primary" }}>
          {label}
        </Typography>
        <EditOutlinedIcon sx={{ fontSize: 16, color: "text.secondary", opacity: 0.7 }} />
        <Box sx={{ fontSize: "14px", fontWeight: 700, color: toneColor || "text.primary" }}>
          <AnimatedAmount value={amount} sign={sign} decreaseIsGood={field === "discount"} />
        </Box>
      </ButtonBase>
    );
  };

  return (
    <Box
      data-testid="bill-paper-summary"
      sx={{
        position: "relative",
        filter: dark
          ? "drop-shadow(0 2px 4px rgba(0,0,0,0.4)) drop-shadow(0 8px 16px rgba(0,0,0,0.28))"
          : "drop-shadow(0 1px 2px rgba(15,23,42,0.08)) drop-shadow(0 6px 14px rgba(15,23,42,0.06))",
      }}
    >
      {/* Main vertical paper sheet */}
      <Box
        sx={{
          position: "relative",
          isolation: "isolate",
          overflow: "hidden",
          bgcolor: "background.paper",
          border: `1px solid ${border}`,
          borderRadius: "4px 4px 10px 10px",
          color: "text.primary",
        }}
      >
        {/* Liquid money fill rising from the bottom — ONLY inside the totals section */}
        <Box
          sx={{
            position: "relative",
            overflow: "hidden",
            p: 2,
          }}
        >
          <Box
            aria-hidden
            data-testid="bill-water-fill"
            data-level={Math.round(fillLevel * 1000) / 1000}
            sx={{
              position: "absolute",
              inset: 0,
              zIndex: -1,
              bgcolor: fillColor,
              transform: `translateY(${(1 - fillLevel) * 100}%)`,
              transition: reduced ? "none" : `transform 0.65s ${EASE}, background-color 0.35s linear`,
            }}
          >
            {/* Wave SVG visible ONLY while moving */}
            <Box
              component="svg"
              viewBox="0 0 400 9"
              preserveAspectRatio="none"
              aria-hidden
              sx={{
                position: "absolute",
                left: 0,
                bottom: "calc(100% - 1px)",
                width: "200%",
                height: 9,
                color: fillColor,
                opacity: moving && !reduced ? 1 : 0,
                transition: "opacity 0.25s",
                animation: moving && !reduced ? `${drift} 1.1s linear infinite` : "none",
              }}
            >
              <path fill="currentColor" d="M0 9V5Q25 0 50 5T100 5T150 5T200 5T250 5T300 5T350 5T400 5V9Z" />
            </Box>
          </Box>

          {/* Completed stamp */}
          {(completed || justCompleted) && (
            <Box
              data-testid="bill-completed-stamp"
              sx={{
                position: "absolute",
                top: 14,
                right: 14,
                zIndex: 2,
                border: `2.5px double ${theme.palette.success.dark}`,
                color: theme.palette.success.dark,
                bgcolor: alpha(theme.palette.background.paper, 0.85),
                px: 1.25,
                py: "3px",
                borderRadius: "4px",
                fontWeight: 700,
                fontSize: "14px",
                letterSpacing: "0.02em",
                transform: "rotate(-8deg)",
                pointerEvents: "none",
                animation: justCompleted && !reduced ? `${stampIn} 0.32s ${EASE} 1 forwards` : "none",
              }}
            >
              {t("invoices.VisualPanel.completedStamp")}
            </Box>
          )}

          {/* Balance hero at top — largest number on the panel */}
          <Box sx={{ mb: 1.75 }}>
            {billNumber && (
              <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: "text.secondary", fontFamily: MONO, fontVariantNumeric: "tabular-nums" }}>
                {billNumber}
              </Typography>
            )}
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mt: 0.25 }}>
              {balanceState === "settled" && <CheckCircleOutlinedIcon sx={{ fontSize: 20, color: "success.dark" }} />}
              {balanceState === "refund" && <UndoOutlinedIcon sx={{ fontSize: 20, color: "warning.dark" }} />}
              <Typography sx={{ fontSize: "14px", fontWeight: 700, color: balanceColor }}>
                {balanceLabel}
              </Typography>
            </Box>
            <Box sx={{ fontSize: { xs: "26px", sm: "30px" }, fontWeight: 700, lineHeight: 1.15, color: balanceColor, mt: 0.25 }}>
              <AnimatedAmount
                value={balanceAmount}
                decreaseIsGood={balanceState === "owes"}
                testId={balanceTestId}
              />
            </Box>
          </Box>

          {/* Paid vs Total progress bar — unmistakably shows how much of the bill is paid */}
          <Box sx={{ mb: 1.75 }} data-testid="paid-progress-section">
            <Box
              role="progressbar"
              aria-valuenow={paidPctDisplay}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t("invoices.VisualPanel.paidOfTotal", {
                paid: rsShort(paid),
                total: rsShort(total),
              })}
              data-testid="paid-progress-bar"
              sx={{
                position: "relative",
                height: 10,
                borderRadius: "999px",
                overflow: "hidden",
                bgcolor: alpha(theme.palette.text.primary, dark ? 0.16 : 0.1),
              }}
            >
              <Box
                data-testid="paid-progress-fill"
                data-ratio={Math.round(fillLevel * 1000) / 1000}
                sx={{
                  width: "100%",
                  height: "100%",
                  borderRadius: "999px",
                  bgcolor: paidBarColor,
                  transformOrigin: "left",
                  transform: `scaleX(${fillLevel})`,
                  transition: reduced ? "none" : `transform 0.5s ${EASE}, background-color 0.3s linear`,
                }}
              />
            </Box>
            <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 1, mt: 0.5 }}>
              <Typography
                data-testid="paid-progress-label"
                sx={{
                  fontSize: "12.5px",
                  fontWeight: 600,
                  color: "text.secondary",
                  fontVariantNumeric: "tabular-nums",
                  lineHeight: 1.4,
                }}
              >
                {t("invoices.VisualPanel.paidOfTotal", {
                  paid: rsShort(paid),
                  total: rsShort(total),
                })}
              </Typography>
              <Typography
                component="span"
                sx={{
                  fontSize: "12.5px",
                  fontWeight: 700,
                  color: isSettled || balanceState === "refund" ? "success.dark" : "text.secondary",
                  fontFamily: MONO,
                  fontVariantNumeric: "tabular-nums",
                  whiteSpace: "nowrap",
                }}
              >
                {paidPctDisplay}%
              </Typography>
            </Box>
          </Box>

          {/* Breakdown lines */}
          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
            {mixed ? (
              <>
                <Box
                  data-testid="mixed-row-rent"
                  sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 32, ...highlightSx("rent") }}
                >
                  <ReceiptLongOutlinedIcon sx={{ fontSize: 18, color: "primary.main", flexShrink: 0 }} />
                  <Typography sx={{ flex: 1, fontSize: "14px", fontWeight: 600, color: "text.secondary" }}>
                    {t("retail.pos.groupRent")}
                  </Typography>
                  <Box sx={{ fontSize: "14px", fontWeight: 700, color: "text.primary" }}>
                    <AnimatedAmount value={rent} />
                  </Box>
                </Box>
                <Box
                  data-testid="mixed-row-items"
                  sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 32, ...highlightSx("items") }}
                >
                  <ShoppingBagOutlinedIcon sx={{ fontSize: 18, color: "info.main", flexShrink: 0 }} />
                  <Typography sx={{ flex: 1, fontSize: "14px", fontWeight: 600, color: "text.secondary" }}>
                    {t("retail.pos.groupItems")}
                  </Typography>
                  <Box sx={{ fontSize: "14px", fontWeight: 700, color: "text.primary" }}>
                    <AnimatedAmount value={items} />
                  </Box>
                </Box>
              </>
            ) : (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 32, ...highlightSx("rent") }}>
                <ReceiptLongOutlinedIcon sx={{ fontSize: 18, color: "primary.main", flexShrink: 0 }} />
                <Typography sx={{ flex: 1, fontSize: "14px", fontWeight: 600, color: "text.secondary" }}>
                  {subtotalLabel || t("common.subtotal")}
                </Typography>
                <Box sx={{ fontSize: "14px", fontWeight: 700, color: "text.primary" }}>
                  <AnimatedAmount value={subTotal} />
                </Box>
              </Box>
            )}

            {returned > 0 && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 32 }}>
                <UndoOutlinedIcon sx={{ fontSize: 18, color: "warning.dark", flexShrink: 0 }} />
                <Typography sx={{ flex: 1, fontSize: "14px", fontWeight: 600, color: "text.secondary" }}>
                  {t("retail.returns.returnedRow")}
                </Typography>
                <Box sx={{ fontSize: "14px", fontWeight: 700, color: "warning.dark" }}>
                  <AnimatedAmount value={returned} sign="−" />
                </Box>
              </Box>
            )}

            {renderTappableRow(
              "transport",
              t("invoices.transport"),
              transport,
              "+",
              <LocalShippingOutlinedIcon sx={{ fontSize: 18 }} />,
            )}

            {renderTappableRow(
              "discount",
              t("common.discount"),
              discount,
              "−",
              <LocalOfferOutlinedIcon sx={{ fontSize: 18 }} />,
              discount > 0 ? theme.palette.success.dark : undefined,
            )}

            {discount > 0 && discountReasonText && (
              <Typography sx={{ fontSize: "12.5px", color: "text.secondary", pl: 3.5, mt: -0.25, lineHeight: 1.4 }}>
                {discountReasonText}
              </Typography>
            )}
            {editable && discount === 0 && editingField !== "discount" && discountHint && (
              <Typography sx={{ fontSize: "12.5px", color: "text.secondary", pl: 3.5, mt: -0.25, lineHeight: 1.4 }}>
                {discountHint}
              </Typography>
            )}

            {lateFees > 0 && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 32, ...highlightSx("late") }}>
                <ScheduleOutlinedIcon sx={{ fontSize: 18, color: "error.main", flexShrink: 0 }} />
                <Typography sx={{ flex: 1, fontSize: "14px", fontWeight: 600, color: "error.main" }}>
                  {t("invoices.ManageInvoiceViews.lateFees")}
                </Typography>
                <Box sx={{ fontSize: "14px", fontWeight: 700, color: "error.main" }}>
                  <AnimatedAmount value={lateFees} sign="+" />
                </Box>
              </Box>
            )}

            {/* Dashed bill divider */}
            <Box
              component="hr"
              sx={{ border: 0, borderTop: `1.5px dashed ${alpha(theme.palette.text.primary, 0.22)}`, my: 0.75 }}
            />

            {/* Grand Total */}
            <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, minHeight: 34 }}>
              <Typography sx={{ flex: 1, fontSize: "14px", fontWeight: 700, color: "text.primary" }}>
                {t("invoices.grandTotal")}
              </Typography>
              <Box sx={{ fontSize: "17px", fontWeight: 700, color: "text.primary" }}>
                <AnimatedAmount value={total} testId={totalTestId} />
              </Box>
            </Box>

            {/* Paid */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                minHeight: 32,
                ...(highlighted === "payment" || highlighted === "refund" ? highlightSx(highlighted) : {}),
              }}
            >
              <PaymentsOutlinedIcon sx={{ fontSize: 18, color: "success.dark", flexShrink: 0 }} />
              <Typography sx={{ flex: 1, fontSize: "14px", fontWeight: 600, color: "text.secondary" }}>
                {t("orders.totalPaid")}
              </Typography>
              <Box sx={{ fontSize: "14px", fontWeight: 700, color: "success.dark" }}>
                <AnimatedAmount value={paid} />
              </Box>
            </Box>

            {/* Bill composition ("made of") bar + compact legend — placed cleanly below breakdown rows */}
            {gross > 0 && (segments.length > 1 || discountPart > 0) && (
              <Box data-testid="bill-composition-bar" sx={{ mt: 1, pt: 1, borderTop: `1px solid ${alpha(theme.palette.text.primary, 0.08)}` }}>
                <Box
                  aria-hidden
                  sx={{
                    position: "relative",
                    height: 6,
                    borderRadius: "4px",
                    overflow: "hidden",
                    bgcolor: alpha(theme.palette.text.primary, 0.08),
                    display: "flex",
                  }}
                >
                  {segments.map((seg) => {
                    const pct = (seg.amount / safeGross) * 100;
                    const active = highlighted === seg.key;
                    return (
                      <Box
                        key={seg.key}
                        sx={{
                          width: `${pct}%`,
                          height: "100%",
                          bgcolor: seg.color,
                          opacity: highlighted && !active ? 0.35 : 1,
                          transition: reduced ? "none" : `opacity 200ms`,
                        }}
                      />
                    );
                  })}
                  {discountPart > 0 && (
                    <Box
                      sx={{
                        position: "absolute",
                        right: 0,
                        top: 0,
                        bottom: 0,
                        width: `${discountPct}%`,
                        bgcolor: theme.palette.success.main,
                        borderLeft: `2px dashed ${theme.palette.background.paper}`,
                        opacity: highlighted && highlighted !== "discount" ? 0.35 : 0.9,
                      }}
                    />
                  )}
                </Box>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.25, mt: 0.75 }}>
                  {segments.map((seg) => {
                    const segPct = Math.round((seg.amount / safeGross) * 100);
                    return (
                      <Box key={seg.key} sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}>
                        <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: seg.color, flexShrink: 0 }} />
                        <Typography
                          component="span"
                          sx={{ fontSize: "12.5px", color: "text.secondary", fontWeight: 600, lineHeight: 1.3, fontVariantNumeric: "tabular-nums" }}
                        >
                          {seg.label} {segPct}%
                        </Typography>
                      </Box>
                    );
                  })}
                  {discountPart > 0 && (
                    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}>
                      <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "success.main", flexShrink: 0 }} />
                      <Typography
                        component="span"
                        sx={{ fontSize: "12.5px", color: "success.dark", fontWeight: 600, lineHeight: 1.3, fontVariantNumeric: "tabular-nums" }}
                      >
                        {t("common.discount")} −{Math.round((discountPart / safeGross) * 100)}%
                      </Typography>
                    </Box>
                  )}
                </Box>
              </Box>
            )}
          </Box>
        </Box>

        {/* Optional footer inside the SAME money card (e.g. compact transaction ledger timeline) */}
        {footer && (
          <Box sx={{ borderTop: `1px solid ${border}`, bgcolor: "background.paper" }}>
            {footer}
          </Box>
        )}
      </Box>
    </Box>
  );
}
