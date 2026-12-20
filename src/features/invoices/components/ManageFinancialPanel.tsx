import { useEffect, useState } from "react";
import { type PaymentMethod } from "../lib/paymentMethods";
import { invoiceTotals } from "../lib/invoiceTotals";
import { todayLocalStr } from "@/lib/dates";
import { ReasonChips, isReasonValid } from "@/components/ui/ReasonChips";
import type { ReasonValue } from "@/features/activity/types";
import { useActivitySettings, useInvoiceActivity, useVoidPayment } from "@/features/activity/hooks/useActivityHooks";
import {
  alpha,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import HistoryIcon from "@mui/icons-material/History";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";

import { Can } from "@/components/auth/Can";
import { WhatsAppButton } from "@/features/whatsapp/components/WhatsAppButton";
import { suggestedTemplate } from "@/features/whatsapp/lib/whatsapp";
import {
  useAddPayment,
  useCompleteInvoice,
  useReopenInvoice,
  useToggleVault,
  useUpdateFees,
} from "../hooks/useInvoiceHooks";
import { invoiceStatusColor, invoiceStatusLabel, moneyState, unitsOut } from "../lib/invoiceStatus";
import { DeleteInvoiceDialog } from "./DeleteInvoiceDialog";
import { InvoicePrintHistoryDialog } from "./InvoicePrintHistoryDialog";
import { ReceiptPrintDialog } from "./ReceiptPrintDialog";
import { CompletionRatingDialog } from "@/features/reviews/components/CompletionRatingDialog";
import { BillPaperSummary, type HighlightSegment } from "./visual/BillPaperSummary";
import { HeldDocumentCard } from "./visual/HeldDocumentCard";
import { CollectRefundCard, type PaymentMode } from "./visual/CollectRefundCard";
import { InlineMoneyLedger, buildMoneyLedgerEntries } from "./visual/InlineMoneyLedger";
import { BillActivityButton } from "./visual/BillActivityButton";
import { CloseInvoiceCard } from "./visual/CloseInvoiceCard";
import { formatCustomerDisplayName, resolveHeldDocument } from "./visual/heldDocument";
import { resolveReasonLabel } from "./visual/reasonLabel";

const MONO = "'JetBrains Mono', monospace";
const rs = (n: number) => `Rs. ${Number(n || 0).toLocaleString()}`;
const num = { fontFamily: MONO, fontVariantNumeric: "tabular-nums" } as const;

interface ManageFinancialPanelProps {
  invoice: any;
  showToast: (message: string, severity?: "error" | "success" | "warning") => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onInvoiceDeleted?: () => void;
}

/** "HH:MM" of the current local time. */
const nowTimeStr = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

/** A back-dated payment's moment as an ISO string, from the chosen day and time (browser local = shop time). */
export const paymentMoment = (ymd: string, hhmm: string) => {
  const d = new Date(`${ymd}T${/^\d{2}:\d{2}$/.test(hhmm) ? hhmm : "12:00"}:00`);
  return Number.isNaN(d.getTime()) ? ymd : d.toISOString();
};

export function ManageFinancialPanel({
  invoice,
  showToast,
  isCollapsed,
  onToggleCollapse,
  onInvoiceDeleted,
}: ManageFinancialPanelProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { data: activitySettings } = useActivitySettings();
  const paymentMutation = useAddPayment();
  const vaultMutation = useToggleVault();
  const feesMutation = useUpdateFees();
  const completeMutation = useCompleteInvoice();
  const reopenMutation = useReopenInvoice();

  const [mode, setMode] = useState<PaymentMode>("collect");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("Cash");
  const [paymentDate, setPaymentDate] = useState(todayLocalStr());
  // Time of a back-dated payment (HH:MM, shop time). Defaults to the current clock time.
  const [paymentTime, setPaymentTime] = useState(nowTimeStr());
  const [paymentReason, setPaymentReason] = useState<ReasonValue | null>(null);
  const [editing, setEditing] = useState<null | "discount" | "transport">(null);
  const [feeDraft, setFeeDraft] = useState("");
  const [discountReason, setDiscountReason] = useState<ReasonValue | null>(null);
  const [voidTarget, setVoidTarget] = useState<{ id: number; amount: number } | null>(null);
  const [voidReason, setVoidReason] = useState<ReasonValue | null>(null);
  const voidMutation = useVoidPayment();
  const { data: invoiceActivity } = useInvoiceActivity(invoice?.invoice_id);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [releaseId, setReleaseId] = useState(true);
  const [justCompleted, setJustCompleted] = useState(false);
  const [highlightedSegment, setHighlightedSegment] = useState<HighlightSegment>(null);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [printOpen, setPrintOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);

  const invoiceId = invoice?.invoice_id;
  // Open on the action that is actually due: Refund when money is owed back to the customer.
  const refundDueNow = invoice
    ? moneyState(
        Number(invoice.total_amount) || 0,
        (invoice.Payments || [])
          .filter((p: any) => !p.is_voided)
          .reduce((s: number, p: any) => s + Number(p.payment_amount || 0), 0),
      ).state === "refund"
    : false;

  useEffect(() => {
    setAmount("");
    setEditing(null);
    setDiscountReason(null);
    setPaymentDate(todayLocalStr());
    setPaymentTime(nowTimeStr());
    setPaymentReason(null);
    setMode(refundDueNow ? "refund" : "collect");
    setConfirmOpen(false);
    setRatingOpen(false);
    setReleaseId(true);
    setJustCompleted(false);
    setHighlightedSegment(null);
  }, [invoiceId, refundDueNow]);

  const border = (theme.palette as any).border?.subtle || theme.palette.divider;

  // ── nothing selected ──
  if (!invoice) {
    return (
      <Box
        onClick={isCollapsed ? onToggleCollapse : undefined}
        sx={{
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "background.paper",
          color: "text.disabled",
          cursor: isCollapsed ? "pointer" : "default",
        }}
      >
        {isCollapsed ? (
          <ChevronLeftIcon />
        ) : (
          <Box sx={{ textAlign: "center", p: 3 }}>
            <AccountBalanceWalletOutlinedIcon sx={{ fontSize: 40, mb: 1 }} />
            <Typography sx={{ fontSize: "14px", fontWeight: 600 }}>
              {t("invoices.ManageInvoiceViews.selectAnInvoiceToOpen")}
            </Typography>
          </Box>
        )}
      </Box>
    );
  }

  // ── figures (unchanged math) ──
  const payments: any[] = (invoice.Payments || []).filter((p: any) => !p.is_voided);
  const paid = payments.reduce((s, p) => s + Number(p.payment_amount || 0), 0);
  const { subTotal, transport, discount, lateFees, total, mixed, rent, items, returned } = invoiceTotals(invoice);
  const money = moneyState(total, paid);
  const out = unitsOut(invoice.InvoiceLines || []);
  const dayRateOut = (invoice.InvoiceLines || []).reduce(
    (s: number, l: any) =>
      s +
      (Number(l.locked_extra_daily_rate) || 0) *
        Math.max(0, Number(l.borrow_quantity || 0) - Number(l.good_returned_qty || 0) - Number(l.defective_returned_qty || 0)),
    0,
  );
  const isCompleted = invoice.status === "Completed";
  const canComplete = !isCompleted && out === 0 && money.state === "settled";
  const docInfo = resolveHeldDocument(invoice);
  const idHeld = docInfo.held;
  const customerName = formatCustomerDisplayName(invoice.Customer);
  const printCount = Number(invoice.print_count || invoice.PrintLogs?.length || 0);
  const activityEvents = invoiceActivity?.events || invoice.activity_events || [];

  const hero = {
    owes: { label: t("invoices.FinancialPanel.customerOwes"), color: theme.palette.error.main },
    refund: { label: t("invoices.FinancialPanel.refundDue"), color: theme.palette.warning.dark },
    settled: {
      label: isCompleted ? t("invoices.FinancialPanel.closed") : t("invoices.FinancialPanel.settled"),
      color: theme.palette.success.dark,
    },
  }[money.state];

  const statusColorKey = invoiceStatusColor(invoice.status);
  const statusPalette =
    statusColorKey === "success"
      ? theme.palette.success
      : statusColorKey === "warning"
        ? theme.palette.warning
        : theme.palette.info;

  // ── collapsed rail ──
  if (isCollapsed) {
    return (
      <Box
        onClick={onToggleCollapse}
        sx={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          py: 3,
          gap: 3,
          cursor: "pointer",
          bgcolor: "background.paper",
          "&:hover": { bgcolor: "action.hover" },
        }}
      >
        <Tooltip title={t("invoices.ManageInvoiceViews.expandTerminal")} placement="left">
          <IconButton aria-label={t("invoices.ManageInvoiceViews.expandTerminal")} sx={{ minWidth: 44, minHeight: 44 }}>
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
            color: hero.color,
            whiteSpace: "nowrap",
            ...num,
          }}
        >
          {hero.label} · {rs(money.amount)}
        </Typography>
      </Box>
    );
  }

  // ── actions ──
  const todayStr = todayLocalStr();
  const isPaymentBackdated = mode === "collect" && paymentDate < todayStr;
  const isPaymentFuture = paymentDate > todayStr;
  const paymentNeedsReason = mode === "refund" || isPaymentBackdated;

  const submitPayment = () => {
    const value = Number(amount);
    if (!(value > 0)) return showToast(t("invoices.ManageInvoiceViews.enterAValidAmount"), "error");
    if (isPaymentFuture) return showToast(t("reasons.futureDateBlocked"), "error");
    if (paymentNeedsReason && !isReasonValid(paymentReason, true)) {
      return showToast(t("reasons.selectReason"), "error");
    }
    if (mode === "refund" && value > paid + 0.005) {
      return showToast(t("invoices.ManageInvoiceViews.cannotRefundMoreThanPaid"), "error");
    }
    paymentMutation.mutate(
      {
        id: invoiceId,
        data: {
          amount: value,
          method,
          is_refund: mode === "refund",
          ...(mode === "collect" && paymentDate !== todayStr ? { payment_date: paymentMoment(paymentDate, paymentTime) } : {}),
          ...(isPaymentBackdated && paymentReason ? { date_reason: paymentReason } : {}),
          ...(mode === "refund" && paymentReason ? { refund_reason: paymentReason } : {}),
        },
      },
      {
        onSuccess: () => {
          showToast(
            mode === "refund" ? t("invoices.ManageInvoiceViews.refundIssued") : t("invoices.ManageInvoiceViews.paymentRecorded"),
            "success",
          );
          setAmount("");
          setPaymentDate(todayStr);
          setPaymentTime(nowTimeStr());
          setPaymentReason(null);
        },
        onError: (e: any) => showToast(e?.message || t("errors.unexpected"), "error"),
      },
    );
  };

  const startEdit = (field: "discount" | "transport") => {
    setEditing(field);
    setFeeDraft(String(field === "discount" ? discount : transport));
    if (field === "discount") {
      setDiscountReason(
        invoice.discount_reason_key
          ? { key: invoice.discount_reason_key, note: invoice.discount_reason_note || "" }
          : null,
      );
    }
  };

  const saveFee = () => {
    const value = Number(feeDraft);
    if (!(value >= 0)) return showToast(t("invoices.ManageInvoiceViews.enterAValidAmount"), "error");
    const discountChanged = editing === "discount" && value !== discount;
    const discountNeedsReason = editing === "discount" && (value > 0 || discountChanged);
    if (discountNeedsReason && !isReasonValid(discountReason, true)) {
      return showToast(t("reasons.discountReasonRequired"), "error");
    }
    feesMutation.mutate(
      {
        id: invoiceId,
        data: {
          transport_fee: editing === "transport" ? value : transport,
          discount_amount: editing === "discount" ? value : discount,
          ...(editing === "discount" && discountReason ? { discount_reason: discountReason } : {}),
        },
      },
      {
        onSuccess: () => {
          showToast(t("invoices.ManageInvoiceViews.feesUpdated"), "success");
          setEditing(null);
          setDiscountReason(null);
        },
        onError: (e: any) => showToast(e?.message || t("errors.unexpected"), "error"),
      },
    );
  };

  const complete = () =>
    completeMutation.mutate(
      { id: invoiceId, release_id_card: idHeld && releaseId },
      {
        onSuccess: () => {
          setJustCompleted(true);
          showToast(t("invoices.FinancialPanel.completedToast"), "success");
          setConfirmOpen(false);
          setRatingOpen(true);
        },
        onError: (e: any) => {
          showToast(e?.message || t("errors.unexpected"), "error");
          setConfirmOpen(false);
        },
      },
    );

  const reopen = () =>
    reopenMutation.mutate(invoiceId, {
      onSuccess: () => {
        setJustCompleted(false);
        showToast(t("invoices.FinancialPanel.reopenedToast"), "success");
      },
      onError: (e: any) => showToast(e?.message || t("errors.unexpected"), "error"),
    });

  const suggested =
    money.state === "owes" && mode === "collect"
      ? money.amount
      : money.state === "refund" && mode === "refund"
        ? money.amount
        : 0;

  const discountEditNeedsReason = editing === "discount" && (Number(feeDraft) > 0 || Number(feeDraft) !== discount);
  const resolvedDiscountReasonLabel = resolveReasonLabel(
    invoice.discount_reason_key,
    "discount",
    activitySettings,
    i18n.language,
    invoice.discount_reason_label,
  );
  const discountReasonText =
    discount > 0 && resolvedDiscountReasonLabel
      ? `${t("reasons.reasonLabel")}: ${resolvedDiscountReasonLabel}${invoice.discount_reason_note ? ` — ${invoice.discount_reason_note}` : ""}`
      : null;

  const ledgerEntries = buildMoneyLedgerEntries(invoice, t, isCompleted);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0, bgcolor: alpha(theme.palette.text.primary, 0.025) }}>
      {/* Header */}
      <Box
        sx={{
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          gap: 1,
          px: 2,
          py: 1,
          bgcolor: "background.paper",
          borderBottom: `1px solid ${border}`,
        }}
      >
        <Typography sx={{ fontWeight: 700, fontSize: "15px", color: "text.primary", ...num }}>
          INV-{invoiceId}
        </Typography>
        <Box
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 0.6,
            px: 1,
            py: "3px",
            borderRadius: "6px",
            bgcolor: alpha(statusPalette.main, 0.12),
            color: statusPalette.dark,
          }}
        >
          <Box aria-hidden sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: statusPalette.main }} />
          <Typography component="span" sx={{ fontSize: "12.5px", fontWeight: 700, lineHeight: 1.3 }}>
            {t(invoiceStatusLabel(invoice.status))}
          </Typography>
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        <IconButton
          onClick={onToggleCollapse}
          aria-label={t("invoices.FinancialPanel.collapse")}
          sx={{ minWidth: 44, minHeight: 44 }}
        >
          <ChevronRightIcon fontSize="small" />
        </IconButton>
      </Box>

      {/* Scrollable body */}
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          p: 1.5,
          display: "flex",
          flexDirection: "column",
          gap: 1.5,
          "& > *": { flexShrink: 0 },
        }}
      >
        {/* 1. Visual Bill Paper Totals + Inline Transaction Ledger inside the same card */}
        <BillPaperSummary
          subTotal={subTotal}
          mixed={mixed}
          rent={rent}
          items={items}
          returned={returned}
          transport={transport}
          discount={discount}
          discountReasonText={discountReasonText}
          discountHint={t("invoices.FinancialPanel.discountHint")}
          lateFees={lateFees}
          total={total}
          paid={paid}
          balanceState={money.state}
          balanceAmount={money.amount}
          balanceLabel={hero.label}
          completed={isCompleted}
          justCompleted={justCompleted}
          highlighted={highlightedSegment}
          balanceTestId="money-hero"
          editable={!isCompleted}
          editingField={editing}
          onStartEdit={startEdit}
          feeEditor={
            editing
              ? {
                  field: editing,
                  value: editing === "discount" ? discount : transport,
                  draft: feeDraft,
                  onDraftChange: setFeeDraft,
                  onSave: saveFee,
                  onCancel: () => setEditing(null),
                  saving: feesMutation.isPending,
                  saveDisabled: discountEditNeedsReason && !isReasonValid(discountReason, true),
                  quickAmounts: editing === "transport" ? [0, 500, 1000, 2000] : [0, 100, 500, 1000],
                  extraContent: discountEditNeedsReason ? (
                    <ReasonChips
                      list="discount"
                      value={discountReason}
                      onChange={setDiscountReason}
                      required
                      error={!isReasonValid(discountReason, true)}
                      dayRate={dayRateOut}
                      onQuickAmount={(a) => setFeeDraft(String(a))}
                    />
                  ) : undefined,
                }
              : null
          }
          footer={
            <InlineMoneyLedger
              entries={ledgerEntries}
              activeSegment={highlightedSegment}
              onHighlight={setHighlightedSegment}
              onRequestVoid={
                !isCompleted
                  ? (paymentId, amt) => {
                      setVoidReason(null);
                      setVoidTarget({ id: paymentId, amount: amt });
                    }
                  : undefined
              }
            />
          }
        />

        {/* 2. Kept Identity Document Card (3D flip + Give back confirmation) */}
        <HeldDocumentCard
          type={docInfo.type}
          held={docInfo.held}
          legacyFallback={docInfo.legacyFallback}
          customerName={customerName || undefined}
          documentNumber={invoice.Customer?.nic_number || null}
          keptAt={invoice.issued_date || invoice.createdAt || null}
          returnedAt={docInfo.returnedAt}
          onToggleHeld={() => vaultMutation.mutate(invoiceId)}
          togglePending={vaultMutation.isPending}
          readOnly={isCompleted}
        />

        {/* 3. Collect vs Refund (impossible to mix up) */}
        {!isCompleted && (
          <CollectRefundCard
            mode={mode}
            onModeChange={(next) => {
              setMode(next);
              setAmount("");
              setPaymentReason(null);
            }}
            paid={paid}
            amount={amount}
            onAmountChange={setAmount}
            suggested={suggested}
            method={method}
            onMethodChange={setMethod}
            paymentDate={paymentDate}
            todayStr={todayStr}
            onPaymentDateChange={setPaymentDate}
            paymentTime={paymentTime}
            onPaymentTimeChange={setPaymentTime}
            paymentReason={paymentReason}
            onPaymentReasonChange={setPaymentReason}
            isPaymentFuture={isPaymentFuture}
            paymentNeedsReason={paymentNeedsReason}
            isPending={paymentMutation.isPending}
            onSubmit={submitPayment}
          />
        )}

        {/* 4. Close the Invoice (checklist + document handover + celebratory Complete) */}
        <CloseInvoiceCard
          isCompleted={isCompleted}
          canComplete={canComplete}
          outCount={out}
          moneyState={money.state}
          moneyAmount={money.amount}
          idHeld={idHeld}
          heldDocType={docInfo.type}
          releaseId={releaseId}
          onReleaseIdChange={setReleaseId}
          onRequestComplete={() => setConfirmOpen(true)}
          onReopen={reopen}
          reopenPending={reopenMutation.isPending}
        />

        {/* 5. Print bill (visible & inviting) + WhatsApp + Bill Activity popup button + More */}
        <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
          <Button
            variant="outlined"
            startIcon={<PrintOutlinedIcon />}
            onClick={() => setPrintOpen(true)}
            data-testid="print-bill-btn"
            sx={{
              flex: "1 1 140px",
              minHeight: 44,
              borderRadius: "10px",
              fontWeight: 700,
              fontSize: "14px",
              textTransform: "none",
              bgcolor: "background.paper",
              color: "text.primary",
              borderColor: (theme.palette as any).border?.strong || theme.palette.divider,
              "&:hover": {
                borderColor: "primary.main",
                bgcolor: alpha(theme.palette.primary.main, 0.06),
              },
            }}
          >
            {t("invoices.FinancialPanel.printBill")}
          </Button>

          {printCount > 0 && (
            <Tooltip title={t("invoices.ManageInvoiceViews.viewBillPrintHistory")}>
              <Button
                variant="outlined"
                onClick={() => setHistoryOpen(true)}
                data-testid="print-count-btn"
                sx={{
                  minHeight: 44,
                  px: 1.25,
                  borderRadius: "10px",
                  fontSize: "13px",
                  fontWeight: 700,
                  textTransform: "none",
                  bgcolor: "background.paper",
                  color: "text.secondary",
                  borderColor: border,
                  ...num,
                }}
              >
                {t("invoices.VisualPanel.printedCount", { count: printCount })}
              </Button>
            </Tooltip>
          )}

          <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexShrink: 0 }}>
            <WhatsAppButton invoiceId={invoiceId} templateKey={suggestedTemplate(invoice.status)} size="medium" />

            {/* Bill Activity popup trigger right next to WhatsApp */}
            <BillActivityButton events={activityEvents} invoiceNumber={`INV-${invoiceId}`} />

            <Tooltip title={t("invoices.FinancialPanel.more")}>
              <IconButton
                onClick={(e) => setMenuAnchor(e.currentTarget)}
                aria-label={t("invoices.FinancialPanel.more")}
                sx={{
                  minWidth: 44,
                  minHeight: 44,
                  border: `1px solid ${border}`,
                  borderRadius: "10px",
                  bgcolor: "background.paper",
                }}
              >
                <MoreHorizIcon />
              </IconButton>
            </Tooltip>
          </Box>

          <Menu
            anchorEl={menuAnchor}
            open={!!menuAnchor}
            onClose={() => setMenuAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
          >
            <Can perform="invoice:print_log:view">
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  setHistoryOpen(true);
                }}
              >
                <ListItemIcon>
                  <HistoryIcon fontSize="small" />
                </ListItemIcon>
                {t("invoices.ManageInvoiceViews.viewBillPrintHistory")}
              </MenuItem>
            </Can>
            <Can perform={["invoice:delete", "invoice:delete:any"]}>
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  setDeleteOpen(true);
                }}
                sx={{ color: "error.main" }}
              >
                <ListItemIcon>
                  <DeleteOutlinedIcon fontSize="small" color="error" />
                </ListItemIcon>
                {t("invoices.delete.button")}
              </MenuItem>
            </Can>
          </Menu>
        </Box>
      </Box>

      {/* Confirm close dialog */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>{t("invoices.FinancialPanel.confirmTitle", { id: invoiceId })}</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: "14px", color: "text.secondary", lineHeight: 1.45 }}>
            {t("invoices.FinancialPanel.confirmBody")}
          </Typography>
          {idHeld && (
            <FormControlLabel
              sx={{ mt: 1 }}
              control={<Checkbox checked={releaseId} onChange={(e) => setReleaseId(e.target.checked)} />}
              label={t("invoices.FinancialPanel.releaseIdToo")}
            />
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirmOpen(false)} color="inherit" sx={{ minHeight: 44, textTransform: "none", fontWeight: 600 }}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={complete}
            variant="contained"
            color="success"
            disableElevation
            disabled={completeMutation.isPending}
            sx={{ minHeight: 44, textTransform: "none", fontWeight: 700 }}
          >
            {t("invoices.FinancialPanel.complete")}
          </Button>
        </DialogActions>
      </Dialog>

      <ReceiptPrintDialog open={printOpen} onClose={() => setPrintOpen(false)} invoice={invoice} />
      <InvoicePrintHistoryDialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        invoiceId={invoiceId}
        invoiceNumber={invoice.invoice_number || `INV-${invoiceId}`}
      />
      <DeleteInvoiceDialog open={deleteOpen} onClose={() => setDeleteOpen(false)} invoice={invoice} onDeleted={onInvoiceDeleted} />

      {/* Void payment dialog */}
      <Dialog open={!!voidTarget} onClose={() => setVoidTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {t("reasons.voidPaymentTitle", { amount: rs(voidTarget?.amount || 0) })}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <ReasonChips
              list="void"
              value={voidReason}
              onChange={setVoidReason}
              required
              error={!isReasonValid(voidReason, true)}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setVoidTarget(null)} color="inherit" sx={{ minHeight: 44, textTransform: "none", fontWeight: 600 }}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="contained"
            color="error"
            disableElevation
            disabled={!voidTarget || !isReasonValid(voidReason, true) || voidMutation.isPending}
            onClick={() => {
              if (!voidTarget || !voidReason) return;
              voidMutation.mutate(
                { invoiceId, paymentId: voidTarget.id, reason: voidReason },
                {
                  onSuccess: () => {
                    showToast(t("reasons.paymentVoided"), "success");
                    setVoidTarget(null);
                  },
                  onError: (err: any) => showToast(err?.message || t("errors.unexpected"), "error"),
                },
              );
            }}
            sx={{ minHeight: 44, textTransform: "none", fontWeight: 700 }}
          >
            {t("reasons.voidPayment")}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Mounted only once completion succeeds, so its review queries never run while idle. */}
      {ratingOpen && (
        <CompletionRatingDialog
          open={ratingOpen}
          onClose={() => setRatingOpen(false)}
          invoiceId={invoiceId}
          customerName={customerName || null}
          showToast={showToast}
        />
      )}
    </Box>
  );
}
