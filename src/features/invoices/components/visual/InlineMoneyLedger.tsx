import { useState } from "react";
import { Box, Button, ButtonBase, IconButton, Tooltip, Typography, alpha, useTheme } from "@mui/material";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import SouthWestIcon from "@mui/icons-material/SouthWest";
import NorthEastIcon from "@mui/icons-material/NorthEast";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { useTranslation } from "react-i18next";
import { fmtPaymentWhen } from "../InvoiceReceipt";
import { formatDisplayDate } from "@/lib/dates";
import type { HighlightSegment } from "./BillPaperSummary";

const MONO = "'JetBrains Mono', monospace";
const VISIBLE_DEFAULT = 3;

export interface LedgerEntry {
  key: string;
  kind: "payment" | "refund" | "voided" | "discount" | "transport" | "late";
  segment: HighlightSegment;
  amount: number;
  label: string;
  method?: string;
  when?: string | null;
  enteredAt?: string | null;
  actorName?: string | null;
  paymentId?: number;
  voidable?: boolean;
}

function staffNameOf(user: any): string | null {
  if (!user) return null;
  const full = `${user.first_name || ""} ${user.last_name || ""}`.trim();
  return full || user.username || null;
}

/** Builds a compact chronological timeline (newest first) from payments and fee traces. */
export function buildMoneyLedgerEntries(invoice: any, t: (k: string, opts?: any) => string, isCompleted: boolean): LedgerEntry[] {
  const entries: Array<LedgerEntry & { sortTime: number }> = [];
  const rawPayments: any[] = invoice?.Payments || [];

  for (const p of rawPayments) {
    const rawAmt = Number(p.payment_amount || 0);
    const isVoided = Boolean(p.is_voided);
    const isRefund = rawAmt < 0;
    const when = p.payment_date || p.createdAt || null;
    const sortTime = when ? new Date(when).getTime() : 0;
    entries.push({
      key: `pay-${p.payment_id ?? sortTime}-${rawAmt}`,
      kind: isVoided ? "voided" : isRefund ? "refund" : "payment",
      segment: isVoided ? null : isRefund ? "refund" : "payment",
      amount: Math.abs(rawAmt),
      label: isVoided
        ? t("invoices.VisualPanel.ledger.voided")
        : isRefund
          ? t("invoices.ManageInvoiceViews.refund")
          : t("invoices.ManageInvoiceViews.payment"),
      method: p.method || undefined,
      when,
      enteredAt: p.entered_at || p.createdAt || null,
      actorName: p.staff_name || staffNameOf(p.User),
      paymentId: p.payment_id,
      voidable: !isVoided && !isCompleted && Boolean(p.payment_id),
      sortTime,
    });
  }

  // Include fee/discount adjustments from traces when present
  const traces: any[] = invoice?.InvoiceTraces || [];
  for (const tr of traces) {
    if (String(tr.event_action || "").toUpperCase() !== "FEES_UPDATED") continue;
    let payload: any = tr.state_payload;
    if (typeof payload === "string") {
      try {
        payload = JSON.parse(payload);
      } catch {
        payload = null;
      }
    }
    const when = tr.occurred_at || tr.createdAt || null;
    const sortTime = when ? new Date(when).getTime() : 0;
    const actorName = staffNameOf(tr.User);
    if (payload && Number(payload.discount_amount) > 0) {
      entries.push({
        key: `trace-disc-${tr.trace_id ?? sortTime}`,
        kind: "discount",
        segment: "discount",
        amount: Number(payload.discount_amount),
        label: t("common.discount"),
        when,
        actorName,
        sortTime,
      });
    }
    if (payload && Number(payload.transport_fee) > 0) {
      entries.push({
        key: `trace-trans-${tr.trace_id ?? sortTime}`,
        kind: "transport",
        segment: "transport",
        amount: Number(payload.transport_fee),
        label: t("invoices.transport"),
        when,
        actorName,
        sortTime,
      });
    }
  }

  return entries
    .sort((a, b) => b.sortTime - a.sortTime)
    .map(({ sortTime: _s, ...rest }) => rest);
}

interface InlineMoneyLedgerProps {
  entries: LedgerEntry[];
  activeSegment: HighlightSegment;
  onHighlight: (segment: HighlightSegment) => void;
  onRequestVoid?: (paymentId: number, amount: number) => void;
}

/**
 * Compact transaction ledger living inside the totals/money card (no separate accordion).
 * Shows latest 3 entries with "Show all (N)" expanding in place.
 * Tapping an entry highlights the corresponding segment of the totals picture above.
 */
export function InlineMoneyLedger({
  entries,
  activeSegment,
  onHighlight,
  onRequestVoid,
}: InlineMoneyLedgerProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);

  const visible = expanded ? entries : entries.slice(0, VISIBLE_DEFAULT);
  const hiddenCount = entries.length - VISIBLE_DEFAULT;

  const entryVisual = (kind: LedgerEntry["kind"]) => {
    switch (kind) {
      case "payment":
        return {
          icon: <SouthWestIcon sx={{ fontSize: 16 }} />,
          color: theme.palette.success.dark,
          bg: alpha(theme.palette.success.main, 0.14),
          sign: "+",
        };
      case "refund":
        return {
          icon: <NorthEastIcon sx={{ fontSize: 16 }} />,
          color: theme.palette.error.main,
          bg: alpha(theme.palette.error.main, 0.12),
          sign: "−",
        };
      case "discount":
        return {
          icon: <LocalOfferOutlinedIcon sx={{ fontSize: 15 }} />,
          color: theme.palette.success.dark,
          bg: alpha(theme.palette.success.main, 0.12),
          sign: "−",
        };
      case "transport":
        return {
          icon: <LocalShippingOutlinedIcon sx={{ fontSize: 15 }} />,
          color: theme.palette.text.secondary,
          bg: alpha(theme.palette.text.primary, 0.08),
          sign: "+",
        };
      case "late":
        return {
          icon: <ScheduleOutlinedIcon sx={{ fontSize: 15 }} />,
          color: theme.palette.error.main,
          bg: alpha(theme.palette.error.main, 0.12),
          sign: "+",
        };
      case "voided":
        return {
          icon: <BlockOutlinedIcon sx={{ fontSize: 15 }} />,
          color: theme.palette.text.disabled,
          bg: alpha(theme.palette.text.primary, 0.06),
          sign: "",
        };
    }
  };

  return (
    <Box data-testid="inline-money-ledger" sx={{ px: 1.5, py: 1.25 }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: entries.length > 0 ? 0.75 : 0 }}>
        <Typography sx={{ fontSize: "12.5px", fontWeight: 700, color: "text.secondary" }}>
          {t("orders.transactionLedger")} ({entries.length})
        </Typography>
        {entries.length === 0 && (
          <Typography sx={{ fontSize: "12.5px", color: "text.secondary" }}>
            {t("orders.noTransactions")}
          </Typography>
        )}
      </Box>

      {visible.length > 0 && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
          {visible.map((entry) => {
            const v = entryVisual(entry.kind);
            const isSelected = Boolean(entry.segment && activeSegment === entry.segment);
            const shortWhen = entry.when ? fmtPaymentWhen(entry.when) : "";
            const paidDay = String(entry.when || "").slice(0, 10);
            const enteredDay = String(entry.enteredAt || "").slice(0, 10);
            const datesDiffer = Boolean(paidDay && enteredDay && paidDay !== enteredDay);

            return (
              <Box
                key={entry.key}
                data-testid={`ledger-entry-${entry.kind}`}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 0.75,
                  borderRadius: "8px",
                  bgcolor: isSelected ? alpha(theme.palette.primary.main, 0.1) : "transparent",
                  transition: "background-color 150ms",
                }}
              >
                <ButtonBase
                  type="button"
                  onClick={() => onHighlight(isSelected ? null : entry.segment)}
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    minHeight: 44,
                    px: 0.75,
                    py: 0.5,
                    borderRadius: "8px",
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    textAlign: "left",
                    "&:hover": { bgcolor: alpha(theme.palette.text.primary, 0.04) },
                  }}
                >
                  <Box
                    aria-hidden
                    sx={{
                      width: 28,
                      height: 28,
                      borderRadius: "8px",
                      bgcolor: v.bg,
                      color: v.color,
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                    }}
                  >
                    {v.icon}
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      sx={{
                        fontSize: "13.5px",
                        fontWeight: 600,
                        color: entry.kind === "voided" ? "text.disabled" : "text.primary",
                        textDecoration: entry.kind === "voided" ? "line-through" : "none",
                        lineHeight: 1.35,
                      }}
                    >
                      {entry.label}
                      {entry.method ? ` · ${entry.method}` : ""}
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: "12.5px",
                        color: "text.secondary",
                        fontVariantNumeric: "tabular-nums",
                        lineHeight: 1.35,
                      }}
                    >
                      {[shortWhen, entry.actorName].filter(Boolean).join(" · ")}
                      {datesDiffer ? ` (${t("reasons.enteredOn", { date: formatDisplayDate(enteredDay) })})` : ""}
                    </Typography>
                  </Box>

                  <Typography
                    sx={{
                      fontSize: "13.5px",
                      fontWeight: 700,
                      color: v.color,
                      fontFamily: MONO,
                      fontVariantNumeric: "tabular-nums",
                      textDecoration: entry.kind === "voided" ? "line-through" : "none",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {v.sign ? `${v.sign} ` : ""}Rs. {entry.amount.toLocaleString()}
                  </Typography>
                </ButtonBase>

                {entry.voidable && entry.paymentId && onRequestVoid && (
                  <Tooltip title={t("reasons.voidPayment")}>
                    <IconButton
                      aria-label={t("reasons.voidPayment")}
                      onClick={() => onRequestVoid(entry.paymentId!, entry.amount)}
                      sx={{
                        minWidth: 44,
                        minHeight: 44,
                        color: "text.disabled",
                        "&:hover": { color: "error.main" },
                      }}
                    >
                      <DeleteOutlinedIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Tooltip>
                )}
              </Box>
            );
          })}
        </Box>
      )}

      {hiddenCount > 0 && (
        <Button
          fullWidth
          size="small"
          onClick={() => setExpanded((e) => !e)}
          endIcon={<ExpandMoreIcon sx={{ transform: expanded ? "rotate(180deg)" : "none", transition: "transform 180ms" }} />}
          data-testid="ledger-toggle-all"
          sx={{
            mt: 0.5,
            minHeight: 44,
            textTransform: "none",
            fontWeight: 700,
            fontSize: "13.5px",
            color: "primary.dark",
          }}
        >
          {expanded
            ? t("invoices.VisualPanel.ledger.showLess")
            : t("invoices.VisualPanel.ledger.showAll", { count: entries.length })}
        </Button>
      )}
    </Box>
  );
}
