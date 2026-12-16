import { useEffect, useState } from "react";
import { formatDisplayDate, formatDateTime } from "@/lib/dates";
import { fetchActivityList } from "@/features/activity/api/activityApi";
import type { ActivityEvent } from "@/features/activity/types";
import { useAuthStore } from "@/stores/useAuthStore";
import { analyseLine } from "@/features/invoices/lib/lineCost";
import { invoiceTotals, lineValueSoFar } from "@/features/invoices/lib/invoiceTotals";
import { iterationsFor, lastBackAt, returnTracesOf } from "@/features/invoices/lib/lineTimes";
import { invoiceStatusLabel } from "@/features/invoices/lib/invoiceStatus";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Chip,
  Button,
  IconButton,
  Divider,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  useTheme,
  useMediaQuery,
  Avatar,
  Stack,
  Tooltip,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import PrintIcon from "@mui/icons-material/Print";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import PersonIcon from "@mui/icons-material/Person";
import BusinessIcon from "@mui/icons-material/Business";
import LockIcon from "@mui/icons-material/Lock";
import PhoneIcon from "@mui/icons-material/Phone";
import BadgeIcon from "@mui/icons-material/Badge";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlined";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import HistoryIcon from "@mui/icons-material/History";
import { ReceiptPrintDialog } from "./ReceiptPrintDialog";
import { WhatsAppButton } from "@/features/whatsapp/components/WhatsAppButton";
import { suggestedTemplate } from "@/features/whatsapp/lib/whatsapp";
import type { TemplateKey } from "@/features/whatsapp/api/whatsapp.api";
import { useTranslation } from "react-i18next";
import { normalizeSaleLines } from "@/features/retail/api/pos.api";
import { ItemsSoldSection } from "./ItemsSoldSection";
import { saleReturnSentence } from "@/features/retail/returns/traceText";
import { eventSentence } from "@/features/activity/lib/eventSentence";
import { TierBadge } from "@/features/customers/components/TierBadge";

export interface ReadOnlyInvoiceModalProps {
  open: boolean;
  onClose: () => void;
  invoice: any | null;
  onOpenInvoice?: () => void;
  whatsAppTemplate?: TemplateKey;
}

export function ReadOnlyInvoiceModal({
  open,
  onClose,
  invoice,
  onOpenInvoice,
  whatsAppTemplate,
}: ReadOnlyInvoiceModalProps) {
  const { t } = useTranslation();
  const dayWords = { today: t("time.today"), yesterday: t("time.yesterday") };
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const canViewActivity = useAuthStore((s) => s.hasPermission("activity:view"));
  const [fetchedEvents, setFetchedEvents] = useState<ActivityEvent[]>([]);

  useEffect(() => {
    if (!open || !invoice?.invoice_id || !canViewActivity) {
      setFetchedEvents([]);
      return;
    }
    let active = true;
    fetchActivityList({ preset: "this_month" }, 1, 20, invoice.invoice_id)
      .then((res) => {
        if (active) setFetchedEvents(res.events ?? []);
      })
      .catch(() => {
        if (active) setFetchedEvents([]);
      });
    return () => {
      active = false;
    };
  }, [open, invoice?.invoice_id, canViewActivity]);

  if (!invoice) return null;

  const lines: any[] =
    invoice.InvoiceLines ||
    invoice.invoice_lines ||
    invoice.lines ||
    [];
  const saleLines = normalizeSaleLines(invoice);
  const isSaleOnly = invoice.bill_kind === "sale" || (lines.length === 0 && saleLines.length > 0);
  const payments: any[] =
    invoice.Payments ||
    invoice.payments ||
    [];
  const traces: any[] =
    invoice.InvoiceTraces ||
    invoice.invoice_traces ||
    invoice.traces ||
    [];

  const returnTraces = returnTracesOf(invoice);
  const issuedAtDay = String(invoice.issued_date || "").slice(0, 10);
  const customer = invoice.Customer || invoice.customer;
  const onBehalf = invoice.OnBehalfOfCustomer || invoice.on_behalf_of_customer;

  const totals = invoiceTotals(invoice);
  const totalAmount = totals.total;
  const totalPaid = payments.reduce(
    (sum: number, p: any) => sum + Number(p.payment_amount || 0),
    0
  );
  const balanceDue = Math.max(0, totalAmount - totalPaid);
  const isSettled = balanceDue <= 0;
  const isActive = invoice.status === "Active";

  const customerName =
    customer?.company_name ||
    `${customer?.first_name || ""} ${customer?.last_name || ""}`.trim() ||
    t("invoices.ReadOnlyInvoiceModal.customer");

  const onBehalfName = onBehalf
    ? onBehalf.company_name ||
      `${onBehalf.first_name || ""} ${onBehalf.last_name || ""}`.trim()
    : null;

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        fullScreen={isMobile}
        maxWidth="md"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: isMobile ? 0 : 3,
              bgcolor: "#ffffff",
              boxShadow: "0 20px 40px -10px rgba(15, 23, 42, 0.2)",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              maxHeight: isMobile ? "100vh" : "90vh",
            },
          },
        }}
      >
        {/* Header */}
        <DialogTitle
          sx={{
            m: 0,
            p: 2.5,
            bgcolor: "#0f172a",
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
            <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: -0.5 }}>
              INV-{invoice.invoice_id}
            </Typography>
            <Chip
              size="small"
              label={invoice.status ? t(invoiceStatusLabel(invoice.status)) : t("invoices.ReadOnlyInvoiceModal.unknown")}
              color={isActive ? "warning" : "success"}
              sx={{
                fontWeight: 700,
                fontSize: "0.72rem",
                height: 22,
                borderRadius: 1,
              }}
            />
            {(invoice.bill_kind === "sale" || invoice.bill_kind === "mixed") && (
              <Chip
                size="small"
                color="warning"
                label={t(invoice.bill_kind === "sale" ? "invoices.sale.saleChip" : "invoices.sale.mixedChip")}
                sx={{
                  fontWeight: 800,
                  fontSize: "0.7rem",
                  height: 22,
                  borderRadius: 1,
                }}
              />
            )}
            {Boolean(invoice.id_card_status) && (
              <Chip
                size="small"
                icon={<LockIcon sx={{ fontSize: 13, color: "#854d0e !important" }} />}
                label={t("customers.CustomerFormDialog.idInVault")}
                sx={{
                  bgcolor: "#fef08a",
                  color: "#854d0e",
                  fontWeight: 700,
                  fontSize: "0.68rem",
                  height: 22,
                }}
              />
            )}
            <Typography
              variant="caption"
              sx={{
                color: "#94a3b8",
                fontVariantNumeric: "tabular-nums",
                display: { xs: "none", sm: "inline" },
              }}
            >
              {t("invoices.ReadOnlyInvoiceModal.issued")} {formatDateTime(invoice.issued_date || invoice.createdAt, dayWords)}
            </Typography>
          </Box>
          <IconButton
            aria-label="close"
            onClick={onClose}
            sx={{
              color: "#94a3b8",
              "&:hover": { color: "#ffffff", bgcolor: "rgba(255, 255, 255, 0.1)" },
            }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        {/* Content */}
        <DialogContent
          dividers
          sx={{
            p: { xs: 2, sm: 3 },
            bgcolor: "#f8fafc",
            overflowY: "auto",
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            gap: 2.5,
          }}
        >
          {/* Customer Context Card */}
          <Box
            sx={{
              p: 2,
              bgcolor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 2.5,
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              justifyContent: "space-between",
              alignItems: { xs: "flex-start", sm: "center" },
              gap: 2,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Avatar
                sx={{
                  width: 44,
                  height: 44,
                  bgcolor: customer?.customer_type === "Business" ? "#4f46e5" : "#475569",
                  fontWeight: 800,
                }}
              >
                {customer?.first_name?.charAt(0) || customer?.company_name?.charAt(0) || "C"}
              </Avatar>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2, color: "#0f172a" }}>
                  {customerName}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.5, flexWrap: "wrap" }}>
                  <Chip
                    size="small"
                    icon={customer?.customer_type === "Business" ? <BusinessIcon sx={{ fontSize: 13 }} /> : <PersonIcon sx={{ fontSize: 13 }} />}
                    label={customer?.customer_type || t("customers.individual")}
                    variant="outlined"
                    sx={{ height: 20, fontSize: "0.68rem", fontWeight: 600 }}
                  />
                  <TierBadge customer={customer} size="sm" placement="invoices" />
                  {customer?.nic_number && (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                      <BadgeIcon sx={{ fontSize: 13, color: "text.secondary" }} />
                      <Typography variant="caption" sx={{ fontFamily: "monospace", color: "text.secondary" }}>
                        {customer.nic_number}
                      </Typography>
                    </Box>
                  )}
                  {customer?.phone_number && (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                      <PhoneIcon sx={{ fontSize: 13, color: "text.secondary" }} />
                      <Typography variant="caption" sx={{ color: "text.secondary" }}>
                        {customer.phone_number}
                      </Typography>
                    </Box>
                  )}
                </Box>
              </Box>
            </Box>

            {onBehalfName && (
              <Box
                sx={{
                  p: 1.25,
                  bgcolor: "#eef2ff",
                  border: "1px solid #c7d2fe",
                  borderRadius: 2,
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  alignSelf: { xs: "stretch", sm: "auto" },
                }}
              >
                <AccountTreeIcon sx={{ fontSize: 16, color: "#4f46e5" }} />
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: "#4f46e5", display: "block", fontSize: "0.68rem" }}>
                    {t("invoices.ReadOnlyInvoiceModal.onBehalfOf")}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: "#1e1b4b" }}>
                    {onBehalfName}
                  </Typography>
                </Box>
              </Box>
            )}
          </Box>

          {/* Equipment Items Table */}
          {(lines.length > 0 || !isSaleOnly) && (
          <Box
            sx={{
              bgcolor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 2.5,
              overflow: "hidden",
            }}
          >
            <Box sx={{ px: 2, py: 1.5, bgcolor: "#f1f5f9", borderBottom: "1px solid #e2e8f0" }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "#0f172a" }}>
                {t("invoices.ReadOnlyInvoiceModal.rentedAssets", { linesCount: lines.length })}
              </Typography>
            </Box>
            <Box sx={{ overflowX: "auto" }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: "#f8fafc" }}>
                    <TableCell sx={{ fontWeight: 700, color: "#475569", fontSize: "0.72rem" }}>{t("accounting.asset")}</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: "#475569", fontSize: "0.72rem" }}>{t("orders.ledger.colOut")}</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: "#475569", fontSize: "0.72rem", textAlign: "center" }}>{t("common.qty")}</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: "#475569", fontSize: "0.72rem" }}>{t("orders.ledger.colBack")}</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: "#475569", fontSize: "0.72rem", textAlign: "center" }}>{t("orders.ledger.colDays")}</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: "#475569", fontSize: "0.72rem", textAlign: "right" }}>{t("invoices.ReadOnlyInvoiceModal.baseRate")}</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: "#475569", fontSize: "0.72rem", textAlign: "right" }}>{t("orders.ledger.colTotal")}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {lines.map((line: any, idx: number) => {
                    const equipName = line.Equipment?.equipment_name || `Asset #${line.equipment_id || idx + 1}`;
                    const qty = Number(line.borrow_quantity || 1);
                    const returnedQty = (Number(line.good_returned_qty) || 0) + (Number(line.defective_returned_qty) || 0);
                    const isFullyReturned = returnedQty >= qty;
                    const lineTotal = lineValueSoFar(line);
                    const iterations = iterationsFor(line.line_id, returnTraces);
                    const backAt = lastBackAt(line, iterations);
                    const info = analyseLine(line, undefined, { issuedAt: invoice.issued_date || invoice.createdAt, backAt });
                    const outAt = issuedAtDay === info.outDate ? invoice.issued_date : info.outDate;

                    return (
                      <TableRow key={line.line_id || idx} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: "#0f172a" }}>
                            {equipName}
                          </Typography>
                          {line.Equipment?.is_bulk_item && (
                            <Chip size="small" label={t("invoices.ReadOnlyInvoiceModal.bulkAsset")} sx={{ height: 16, fontSize: "0.6rem", mt: 0.25 }} />
                          )}
                        </TableCell>
                        <TableCell sx={{ fontVariantNumeric: "tabular-nums", fontFamily: "'JetBrains Mono', monospace", fontSize: "0.76rem", fontWeight: 600, color: "#0f172a" }}>
                          {outAt ? formatDateTime(outAt, dayWords) : "—"}
                        </TableCell>
                        <TableCell sx={{ textAlign: "center", fontVariantNumeric: "tabular-nums", fontFamily: "'JetBrains Mono', monospace", fontWeight: 700 }}>
                          {qty}
                          <Typography component="div" variant="caption" sx={{ fontWeight: 700, color: isFullyReturned ? "success.dark" : "text.secondary", fontFamily: "inherit" }}>
                            {isFullyReturned ? t("invoices.returned") : t("invoices.ReadOnlyInvoiceModal.returnedOf", { returned: returnedQty, qty })}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ fontVariantNumeric: "tabular-nums", fontFamily: "'JetBrains Mono', monospace", fontSize: "0.76rem", fontWeight: 600, color: backAt ? "success.dark" : "text.secondary" }}>
                          {backAt ? formatDateTime(backAt, dayWords) : t("orders.ledger.notBackYet")}
                        </TableCell>
                        <TableCell sx={{ textAlign: "center", fontVariantNumeric: "tabular-nums", fontFamily: "'JetBrains Mono', monospace", fontWeight: 800 }}>
                          {info.daysOut}
                        </TableCell>
                        <TableCell sx={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }}>
                          Rs. {Number(line.locked_base_price || 0).toLocaleString()}
                          <Typography component="div" variant="caption" color="text.secondary" sx={{ fontFamily: "inherit" }}>
                            {t("invoices.ReadOnlyInvoiceModal.minDaySExtraRs", { value: line.locked_minimum_days || 1, value2: Number(line.locked_extra_daily_rate || 0).toLocaleString() })}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: 800, color: "#0f172a", fontFamily: "'JetBrains Mono', monospace" }}>
                          Rs. {lineTotal.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Box>
          </Box>
          )}

          <ItemsSoldSection invoice={invoice} onBeforeReturn={onClose} />

          {/* Financial Breakdown Card */}
          <Box
            sx={{
              p: 2.5,
              bgcolor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 2.5,
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
              gap: 2,
            }}
          >
            {/* Left: Costs breakdown */}
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
              <Typography variant="caption" sx={{ fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5 }}>
                {t("invoices.ReadOnlyInvoiceModal.orderSummary")}
              </Typography>
              {totals.mixed ? (
                <>
                  <Box data-testid="totals-rent" sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" color="text.secondary">{t("retail.pos.groupRent")}</Typography>
                    <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>
                      Rs. {totals.rent.toLocaleString()}
                    </Typography>
                  </Box>
                  <Box data-testid="totals-items" sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" color="text.secondary">{t("retail.pos.groupItems")}</Typography>
                    <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>
                      Rs. {totals.items.toLocaleString()}
                    </Typography>
                  </Box>
                </>
              ) : (
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="body2" color="text.secondary">{t("common.subtotal")}</Typography>
                <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>
                  Rs. {totals.subTotal.toLocaleString()}
                </Typography>
              </Box>
              )}
              {totals.returned > 0 && (
                <Box data-testid="totals-returned" sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">{t("retail.returns.returnedRow")}</Typography>
                  <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 600, color: "#b45309", fontFamily: "'JetBrains Mono', monospace" }}>
                    − Rs. {totals.returned.toLocaleString()}
                  </Typography>
                </Box>
              )}
              {totals.lateFees > 0 && (
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">{t("invoices.ManageInvoiceViews.lateFees")}</Typography>
                  <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 600, color: "#b91c1c", fontFamily: "'JetBrains Mono', monospace" }}>
                    + Rs. {totals.lateFees.toLocaleString()}
                  </Typography>
                </Box>
              )}
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="body2" color="text.secondary">{t("invoices.ManageInvoiceViews.transportFee")}</Typography>
                <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>
                  + Rs. {Number(invoice.transport_fee || 0).toLocaleString()}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="body2" color="text.secondary">{t("common.discount")}</Typography>
                <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 600, color: "#10b981", fontFamily: "'JetBrains Mono', monospace" }}>
                  - Rs. {Number(invoice.discount_amount || 0).toLocaleString()}
                </Typography>
              </Box>
              {Number(invoice.discount_amount || 0) > 0 && (invoice.discount_reason_label || invoice.discount_reason_key) && (
                <Typography variant="caption" color="text.secondary" sx={{ textAlign: "right", mt: -0.5 }}>
                  {t("reasons.reasonLabel")}: {invoice.discount_reason_label || invoice.discount_reason_key}
                  {invoice.discount_reason_note ? ` — ${invoice.discount_reason_note}` : ""}
                </Typography>
              )}
              <Divider sx={{ my: 0.5 }} />
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "#0f172a" }}>{t("invoices.grandTotal")}</Typography>
                <Typography variant="subtitle1" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 900, color: "#0f172a", fontFamily: "'JetBrains Mono', monospace" }}>
                  Rs. {totalAmount.toLocaleString()}
                </Typography>
              </Box>
            </Box>

            {/* Middle: Payments collected */}
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
              <Typography variant="caption" sx={{ fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5 }}>
                {t("invoices.ReadOnlyInvoiceModal.paymentsCollected")}
              </Typography>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="body2" color="text.secondary">{t("orders.totalPaid")}</Typography>
                <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 700, color: "#059669", fontFamily: "'JetBrains Mono', monospace" }}>
                  Rs. {totalPaid.toLocaleString()}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="body2" color="text.secondary">{t("accounting.CashFlowSummary.transactions")}</Typography>
                <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 600 }}>
                  {t("invoices.ReadOnlyInvoiceModal.recordS", { paymentsCount: payments.length })}
                </Typography>
              </Box>
              {payments.length > 0 && (
                <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                  {payments.slice(0, 3).map((p: any, i: number) => {
                    const paidDay = String(p.payment_date || p.createdAt || "").slice(0, 10);
                    const enteredDay = String(p.entered_at || p.createdAt || "").slice(0, 10);
                    const datesDiffer = paidDay && enteredDay && paidDay !== enteredDay;
                    return (
                      <Box key={p.payment_id || i} sx={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem" }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {p.method || t("orders.methodCash")} ({formatDateTime(p.payment_date || p.createdAt, dayWords)}
                          {datesDiffer ? ` · ${t("reasons.enteredOn", { date: formatDisplayDate(enteredDay) })}` : ""})
                        </Typography>
                        <Typography variant="caption" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>
                          Rs. {Number(p.payment_amount).toLocaleString()}
                        </Typography>
                      </Box>
                    );
                  })}
                  {payments.length > 3 && (
                    <Typography variant="caption" color="text.disabled" sx={{ fontStyle: "italic" }}>
                      {t("invoices.ReadOnlyInvoiceModal.morePayments", { value: payments.length - 3 })}
                    </Typography>
                  )}
                </Stack>
              )}
            </Box>

            {/* Right: Net Balance Status */}
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                bgcolor: isSettled ? "#f0fdf4" : "#fef2f2",
                border: "1px solid",
                borderColor: isSettled ? "#bbf7d0" : "#fca5a5",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                textAlign: "center",
              }}
            >
              {isSettled ? (
                <>
                  <CheckCircleOutlineIcon sx={{ fontSize: 32, color: "#16a34a", mb: 0.5 }} />
                  <Typography variant="caption" sx={{ fontWeight: 800, color: "#16a34a", textTransform: "uppercase" }}>
                    {t("invoices.ReadOnlyInvoiceModal.fullySettled")}
                  </Typography>
                  <Typography variant="h6" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 900, color: "#15803d" }}>
                    {t("invoices.ReadOnlyInvoiceModal.rs0")}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t("invoices.ReadOnlyInvoiceModal.noOutstandingBalance")}
                  </Typography>
                </>
              ) : (
                <>
                  <ErrorOutlineIcon sx={{ fontSize: 32, color: "#dc2626", mb: 0.5 }} />
                  <Typography variant="caption" sx={{ fontWeight: 800, color: "#dc2626", textTransform: "uppercase" }}>
                    {t("invoices.ReadOnlyInvoiceModal.balanceOutstanding")}
                  </Typography>
                  <Typography variant="h6" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 900, color: "#b91c1c" }}>
                    Rs. {balanceDue.toLocaleString()}
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#dc2626", fontWeight: 600 }}>
                    {t("invoices.ReadOnlyInvoiceModal.paymentPending")}
                  </Typography>
                </>
              )}
            </Box>
          </Box>

          {/* Activity Events (with Checked state) */}
          {(fetchedEvents.length > 0 || (invoice.activity_events?.length ?? 0) > 0) && (
            <Box sx={{ bgcolor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 2.5, p: 2, mt: 1.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 800, color: "#0f172a", textTransform: "uppercase", letterSpacing: 0.5, display: "block", mb: 1 }}>
                {t("activity.billActivityTitle")}
              </Typography>
              <Stack spacing={0.75}>
                {(fetchedEvents.length > 0 ? fetchedEvents : invoice.activity_events || []).map((ev: any) => (
                  <Box key={ev.event_id} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1 }}>
                    <Typography variant="caption" sx={{ color: "#334155", fontWeight: 600 }}>
                      {eventSentence(ev)}
                    </Typography>
                    <Chip
                      size="small"
                      label={ev.checked_at ? `✓ ${ev.checked_by_name || t("activity.checked")}` : t("activity.notChecked")}
                      color={ev.checked_at ? "success" : "default"}
                      variant={ev.checked_at ? "filled" : "outlined"}
                      sx={{ height: 18, fontSize: "0.62rem", fontWeight: 700 }}
                    />
                  </Box>
                ))}
              </Stack>
            </Box>
          )}

          {/* Activity / Trace Highlights (if available) */}
          {traces.length > 0 && (
            <Box sx={{ bgcolor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 2.5, p: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                <HistoryIcon sx={{ fontSize: 16, color: "#64748b" }} />
                <Typography variant="caption" sx={{ fontWeight: 800, color: "#0f172a", textTransform: "uppercase", letterSpacing: 0.5 }}>
                  {t("invoices.ReadOnlyInvoiceModal.auditActivity", { tracesCount: traces.length })}
                </Typography>
              </Box>
              <Stack spacing={0.75}>
                {traces.slice(0, 4).map((trace: any, i: number) => (
                  <Box key={trace.trace_id || i} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Chip
                        size="small"
                        label={trace.event_action || trace.event_category || "EVENT"}
                        sx={{ height: 18, fontSize: "0.62rem", fontWeight: 700 }}
                      />
                      <Typography variant="caption" sx={{ color: "#334155" }}>
                        {saleReturnSentence(trace, t) || trace.comments || t("invoices.ReadOnlyInvoiceModal.activityLogged")}
                      </Typography>
                    </Box>
                    <Typography variant="caption" sx={{ color: "text.disabled", fontVariantNumeric: "tabular-nums" }}>
                      {trace.createdAt ? formatDateTime(trace.createdAt, dayWords) : ""}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Box>
          )}
        </DialogContent>

        {/* Actions */}
        <DialogActions sx={{ px: 3, py: 2, bgcolor: "#ffffff", borderTop: "1px solid #e2e8f0", justifyContent: "space-between" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<PrintIcon />}
              onClick={() => setIsPrintOpen(true)}
              sx={{
                borderRadius: 2,
                fontWeight: 700,
                textTransform: "none",
                borderColor: "#cbd5e1",
                color: "#334155",
              }}
            >
              {t("invoices.ReadOnlyInvoiceModal.printReceipt")}
            </Button>
            {onOpenInvoice && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<OpenInNewIcon />}
                onClick={onOpenInvoice}
                sx={{
                  borderRadius: 2,
                  fontWeight: 700,
                  textTransform: "none",
                  borderColor: "#f59e0b",
                  color: "#b45309",
                  "&:hover": { bgcolor: "#fef3c7", borderColor: "#d97706" },
                }}
              >
                {t("dashboard.openInvoices.openInvoice", "Open invoice")}
              </Button>
            )}
            {invoice?.invoice_id && (() => {
              const hasPhone = Boolean(customer?.phone_number);
              const btn = (
                <WhatsAppButton
                  variant="button"
                  size="small"
                  invoiceId={Number(invoice.invoice_id)}
                  templateKey={whatsAppTemplate ?? suggestedTemplate(invoice.status)}
                  disabled={onOpenInvoice ? !hasPhone : false}
                />
              );
              return onOpenInvoice && !hasPhone ? (
                <Tooltip title={t("dashboard.openInvoices.noPhoneTooltip", "No phone number on file")}>
                  <span>{btn}</span>
                </Tooltip>
              ) : btn;
            })()}
          </Box>

          <Button
            variant="contained"
            size="small"
            onClick={onClose}
            sx={{
              borderRadius: 2,
              fontWeight: 700,
              textTransform: "none",
              bgcolor: "#0f172a",
              "&:hover": { bgcolor: "#1e293b" },
              px: 3,
            }}
          >
            {t("common.close")}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Embedded thermal print dialog if requested */}
      {isPrintOpen && (
        <ReceiptPrintDialog
          open={isPrintOpen}
          onClose={() => setIsPrintOpen(false)}
          invoice={invoice}
        />
      )}
    </>
  );
}
