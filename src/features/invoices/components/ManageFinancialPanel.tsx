import { usePlanChecker } from "@/features/plan/usePlan";
import { useEffect, useState } from "react";
import { type PaymentMethod } from "../lib/paymentMethods";
import { invoiceTotals } from "../lib/invoiceTotals";
import { todayLocalStr } from "@/lib/dates";
import { ReasonChips, isReasonValid } from "@/components/ui/ReasonChips";
import type { ReasonValue } from "@/features/activity/types";
import { useInvoiceActivity, useVoidPayment } from "@/features/activity/hooks/useActivityHooks";
import {
  Badge,
  Box,
  Button,
  ButtonBase,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  FormControlLabel,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";

import { Can } from "@/components/auth/Can";
import { BigAction, ColumnHeader, Icon, MoneyInput, NoteButtons, PaymentTiles, DialogHead, dialogFoot, dialogPaper, NoButton } from "@/components/ui/pictures";
import { useAuthStore } from "@/stores/useAuthStore";
import { WhatsAppButton } from "@/features/whatsapp/components/WhatsAppButton";
import { suggestedTemplate } from "@/features/whatsapp/lib/whatsapp";
import {
  useAddPayment,
  useCompleteInvoice,
  useReopenInvoice,
  useToggleVault,
  useUpdateFees,
} from "../hooks/useInvoiceHooks";
import { moneyState, unitsOut } from "../lib/invoiceStatus";
import { paymentErrorText } from "../lib/paymentErrors";
import { FeeLineEditor, FeeLineList, type FeeLine } from "./FeeLines";
import { DeleteInvoiceDialog } from "./DeleteInvoiceDialog";
import { InvoicePrintHistoryDialog } from "./InvoicePrintHistoryDialog";
import { useBillPrint } from "../billPrint/useBillPrint";
import { BillPreviewDialog } from "../billPrint/BillPreviewDialog";
import { PrintNoteDialog } from "../billPrint/PrintNoteDialog";
import { BillSignatureButton } from "@/features/signatures/components/BillSignatureButton";
import { GiveBackDocDialog } from "./GiveBackDocDialog";
import { UndoPaymentDialog } from "./UndoPaymentDialog";
import { DOC_ICONS, methodIcon, Money, Payments, signed, useMethodName } from "./billWindow/BillMoney";
import type { PaymentRow } from "./billWindow/model";
import { CompletionRatingDialog } from "@/features/reviews/components/CompletionRatingDialog";
import { BillActivityDialog, uncheckedCount } from "./visual/BillActivityDialog";
import { formatCustomerDisplayName, heldDocumentLabelKey, resolveHeldDocument } from "./visual/heldDocument";

const rs = (n: number) => `Rs. ${Number(n || 0).toLocaleString()}`;
const num = { fontVariantNumeric: "tabular-nums" } as const;
const TILE = {
  display: "flex",
  alignItems: "center",
  gap: "9px",
  minHeight: 54,
  px: "10px",
  borderRadius: "12px",
  border: "2px solid",
  borderColor: "divider",
  textAlign: "left",
  "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: "2px" },
} as const;

const MENU_ITEM = { minHeight: 48, fontWeight: 600, "& .MuiListItemIcon-root": { minWidth: 38, color: "inherit" } } as const;

type PayMode = "collect" | "refund";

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
  const { t } = useTranslation();
  const allowed = useAuthStore((st) => st.hasPermission);
  const canEdit = allowed("invoice:edit");
  const canPlan = usePlanChecker();
  // A rule the plan must switch on, so an unknown plan never locks. GearGrid support can still fix a mistake.
  const locksPrinted = useAuthStore((st) => st.user?.plan?.features?.["invoices.print_lock"] === true && !st.user?.support);
  const paymentMutation = useAddPayment();
  const vaultMutation = useToggleVault();
  const feesMutation = useUpdateFees();
  const completeMutation = useCompleteInvoice();
  const reopenMutation = useReopenInvoice();

  const [mode, setMode] = useState<PayMode>("collect");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("Cash");
  const [paymentDate, setPaymentDate] = useState(todayLocalStr());
  // Time of a back-dated payment (HH:MM, shop time). Defaults to the current clock time.
  const [paymentTime, setPaymentTime] = useState(nowTimeStr());
  const [paymentReason, setPaymentReason] = useState<ReasonValue | null>(null);
  const [editing, setEditing] = useState<null | "discount" | "transport">(null);
  const [feeDraft, setFeeDraft] = useState("");
  const [discountReason, setDiscountReason] = useState<ReasonValue | null>(null);
  const [voidTarget, setVoidTarget] = useState<{ id: number; amount: number; method: string } | null>(null);
  const [voidReason, setVoidReason] = useState<ReasonValue | null>(null);
  const voidMutation = useVoidPayment();
  const methodName = useMethodName();
  const { data: invoiceActivity } = useInvoiceActivity(invoice?.invoice_id);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [releaseId, setReleaseId] = useState(true);
  const [undoTarget, setUndoTarget] = useState<PaymentRow | null>(null);
  const [giveBackOpen, setGiveBackOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  /** A press in the ⋯ menu: the menu goes away and the window comes. */
  const fromMenu = (open: (on: boolean) => void) => () => {
    setMenuAnchor(null);
    open(true);
  };
  const [noteOpen, setNoteOpen] = useState(false);
  const printing = useBillPrint(invoice?.invoice_id);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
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
    setVoidTarget(null);
    setUndoTarget(null);
    setGiveBackOpen(false);
    setDateOpen(false);
  }, [invoiceId, refundDueNow]);

  // ── nothing selected ──
  if (!invoice) {
    return (
      <Box
        onClick={isCollapsed ? onToggleCollapse : undefined}
        sx={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1, p: 2, color: "text.secondary", textAlign: "center", cursor: isCollapsed ? "pointer" : "default" }}
      >
        <Icon name={isCollapsed ? "cash" : "list"} size={isCollapsed ? 26 : 44} />
        {!isCollapsed && <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{t("invoices.ManageInvoiceViews.selectAnInvoiceToOpen")}</Typography>}
      </Box>
    );
  }

  // ── figures (unchanged math) ──
  const payments: any[] = (invoice.Payments || []).filter((p: any) => !p.is_voided);
  const paid = payments.reduce((s, p) => s + Number(p.payment_amount || 0), 0);
  const { transport, discount, total } = invoiceTotals(invoice);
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
  // Money taken, or the customer holds it on paper: amounts are added to or taken off, never typed over.
  const moneyLocked = invoice.money_locked === true;
  const billLocked = locksPrinted && (moneyLocked || printCount > 0);
  const byLines = moneyLocked || !canEdit;
  const feeLines: FeeLine[] = invoice.fee_lines ?? [];
  const canFee = (kind: "discount" | "transport") => canEdit || allowed(kind === "discount" ? "invoice:field:edit_discount" : "invoice:field:edit_transport_fee");
  const activityEvents = invoiceActivity?.events || invoice.activity_events || [];
  const newActivity = uncheckedCount(activityEvents);

  const hero = {
    owes: { label: t("invoices.billWindow.owes"), color: "var(--gg-bad, #B91C1C)" },
    refund: { label: t("invoices.billWindow.refund"), color: "var(--gg-bad, #B91C1C)" },
    settled: { label: t("invoices.billWindow.allPaid"), color: "var(--gg-good, #047857)" },
  }[money.state];

  // ── collapsed rail ──
  if (isCollapsed) {
    return (
      <Box
        onClick={onToggleCollapse}
        sx={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", py: 2, gap: 2, cursor: "pointer", "&:hover": { bgcolor: "action.hover" } }}
      >
        <Tooltip title={t("invoices.ManageInvoiceViews.expandTerminal")} placement="left">
          <IconButton aria-label={t("invoices.ManageInvoiceViews.expandTerminal")} sx={{ width: 44, height: 44 }}>
            <Box component="span" sx={{ display: "grid", transform: "rotate(180deg)" }}><Icon name="go" size={20} /></Box>
          </IconButton>
        </Tooltip>
        <Icon name="cash" size={24} />
        <Typography sx={{ writingMode: "vertical-rl", transform: "rotate(180deg)", fontWeight: 800, fontSize: 14, color: hero.color, whiteSpace: "nowrap", ...num }}>
          {hero.label}{money.state === "settled" ? "" : ` · ${rs(money.amount)}`}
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

  const feeSaved = {
    onSuccess: () => {
      showToast(t("invoices.ManageInvoiceViews.feesUpdated"), "success");
      setEditing(null);
      setDiscountReason(null);
    },
    onError: (e: any) => showToast(e?.message || t("errors.unexpected"), "error"),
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
      feeSaved,
    );
  };

  const complete = () =>
    completeMutation.mutate(
      { id: invoiceId, release_id_card: idHeld && releaseId },
      {
        onSuccess: () => {
          showToast(t("invoices.FinancialPanel.completedToast"), "success");
          setConfirmOpen(false);
          if (canPlan("invoices.reviews")) setRatingOpen(true);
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
  const numericAmount = Number(amount) || 0;
  const canSubmit =
    !paymentMutation.isPending && numericAmount > 0 && !isPaymentFuture && (!paymentNeedsReason || isReasonValid(paymentReason, true));
  const changeMode = (next: PayMode) => {
    setMode(next);
    setAmount("");
    setPaymentReason(null);
    setDateOpen(false);
    setPaymentDate(todayStr);
  };

  // Why the bill cannot be finished yet, in words.
  const blockers = [
    out > 0 ? t("invoices.FinancialPanel.itemsOut", { count: out }) : "",
    money.state === "owes" ? t("invoices.FinancialPanel.collectFirst", { amount: rs(money.amount) }) : "",
    money.state === "refund" ? t("invoices.FinancialPanel.refundFirst", { amount: rs(money.amount) }) : "",
  ].filter(Boolean);
  const docName = docInfo.type ? t(heldDocumentLabelKey(docInfo.type)) : t("invoices.VisualPanel.doc.none");
  const everKept = idHeld || Boolean(docInfo.type) || Boolean(docInfo.returnedAt);
  const toggleDoc = () => vaultMutation.mutate(invoiceId);

  const feeTiles = [
    { key: "transport" as const, icon: "truck" as const, label: t("invoices.transport"), value: transport, sign: "+", edit: t("invoices.pay.editTransport") },
    { key: "discount" as const, icon: "cut" as const, label: t("common.discount"), value: discount, sign: "−", edit: t("invoices.pay.editDiscount") },
    // Left out of the plan: gone, unless this bill already has one.
  ].filter((f) => f.value > 0 || canPlan(`invoices.${f.key}`));
  const editingTile = feeTiles.find((f) => f.key === editing);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <ColumnHeader
        icon="cash"
        title={t("invoices.newBill.much")}
        right={
          <IconButton onClick={onToggleCollapse} aria-label={t("invoices.FinancialPanel.collapse")} sx={{ width: 44, height: 44, mr: "-8px", color: "inherit" }}>
            <Icon name="go" size={20} />
          </IconButton>
        }
      />

      <Box data-money-scroll tabIndex={-1} sx={{ flex: 1, minHeight: 0, overflowY: "auto", p: "12px", display: "flex", flexDirection: "column", gap: "14px", outline: "none", "& > *": { flexShrink: 0 } }}>
        <Money invoice={invoice} />

        {/* take money / give money back */}
        {!isCompleted && (
          <Box data-testid="collect-refund-card" data-mode={mode} sx={{ display: "flex", flexDirection: "column", gap: "9px", p: "10px", borderRadius: "14px", border: "2px solid", borderColor: mode === "refund" ? "var(--gg-bad, #B91C1C)" : "var(--gg-good, #047857)" }}>
            <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "7px" }}>
              {(["collect", "refund"] as const).map((m) => (
                <ButtonBase
                  key={m}
                  focusRipple
                  data-testid={`mode-btn-${m}`}
                  aria-pressed={mode === m}
                  disabled={m === "refund" && paid <= 0}
                  onClick={() => changeMode(m)}
                  sx={{
                    ...TILE,
                    justifyContent: "center",
                    minHeight: 48,
                    fontWeight: 800,
                    fontSize: 15,
                    bgcolor: mode === m ? (m === "refund" ? "#B91C1C" : "#047857") : "transparent",
                    borderColor: mode === m ? "transparent" : "divider",
                    color: mode === m ? "#fff" : "text.primary",
                    "&.Mui-disabled": { opacity: 0.45 },
                  }}
                >
                  <Icon name={m === "refund" ? "drawerOut" : "drawerIn"} size={24} />
                  {m === "refund" ? t("invoices.pay.giveBack") : t("invoices.pay.take")}
                </ButtonBase>
              ))}
            </Box>
            <MoneyInput
              label={t("invoices.pay.amount")}
              value={numericAmount}
              onChange={(v) => setAmount(v ? String(v) : "")}
              all={suggested || undefined}
            />
            <NoteButtons onAdd={(n) => setAmount(String(numericAmount + n))} />
            {numericAmount > 0 && <PaymentTiles label={t("invoices.pay.paidBy")} value={method} onChange={setMethod} />}
            {mode === "collect" && !dateOpen && (
              <ButtonBase focusRipple onClick={() => setDateOpen(true)} aria-label={t("invoices.pay.changeDate")} sx={{ alignSelf: "flex-start", minHeight: 44, gap: "7px", px: "4px", borderRadius: "8px", fontWeight: 700, fontSize: 14, color: "text.secondary" }}>
                <Icon name="cal" size={20} />
                {t("time.today")}
              </ButtonBase>
            )}
            {mode === "collect" && dateOpen && (
              <Box sx={{ display: "grid", gridTemplateColumns: isPaymentBackdated ? "1fr 1fr" : "1fr", gap: "7px" }}>
                <TextField
                  type="date"
                  size="small"
                  label={t("invoices.pay.date")}
                  value={paymentDate}
                  onChange={(e) => e.target.value && setPaymentDate(e.target.value)}
                  error={isPaymentFuture}
                  helperText={isPaymentFuture ? t("reasons.futureDateBlocked") : undefined}
                  slotProps={{ htmlInput: { max: todayStr, "aria-label": t("invoices.pay.date") }, inputLabel: { shrink: true } }}
                />
                {isPaymentBackdated && (
                  <TextField
                    type="time"
                    size="small"
                    label={t("invoices.pay.time")}
                    value={paymentTime}
                    onChange={(e) => setPaymentTime(e.target.value)}
                    slotProps={{ htmlInput: { "aria-label": t("invoices.pay.time") }, inputLabel: { shrink: true } }}
                  />
                )}
              </Box>
            )}
            {paymentNeedsReason && (
              <ReasonChips
                list={mode === "refund" ? "refund" : "backdate"}
                value={paymentReason}
                onChange={setPaymentReason}
                required
                error={!isReasonValid(paymentReason, true)}
              />
            )}
            <Box sx={{ display: "flex" }}>
              <BigAction
                data-testid="payment-confirm-btn"
                tone={mode === "refund" ? "out" : "in"}
                icons={[<Icon key="d" name={mode === "refund" ? "drawerOut" : "drawerIn"} size={26} />]}
                label={mode === "refund" ? `${t("invoices.pay.giveBack")} ${rs(numericAmount)}` : `${t("invoices.pay.take")} ${rs(numericAmount)}`}
                disabled={!canSubmit}
                onClick={submitPayment}
                sx={{ fontSize: 17 }}
              />
            </Box>
          </Box>
        )}

        {/* transport and discount */}
        {!isCompleted && feeTiles.length > 0 && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: "9px" }}>
            <Box sx={{ display: "grid", gridTemplateColumns: feeTiles.length > 1 ? "1fr 1fr" : "1fr", gap: 1 }}>
              {feeTiles.map((f) => (
                <ButtonBase
                  key={f.key}
                  focusRipple
                  data-testid={`fee-${f.key}`}
                  aria-label={f.edit}
                  aria-expanded={editing === f.key}
                  disabled={!canFee(f.key)}
                  onClick={() => (editing === f.key ? setEditing(null) : startEdit(f.key))}
                  sx={{ ...TILE, borderColor: editing === f.key ? "text.primary" : "divider" }}
                >
                  <Icon name={f.icon} size={24} />
                  <Box component="span" sx={{ minWidth: 0 }}>
                    <Box component="span" sx={{ display: "block", fontSize: 13, color: "text.secondary", overflowWrap: "anywhere" }}>{f.label}</Box>
                    <Box component="b" sx={{ display: "block", fontSize: 17, ...num }}>{f.value ? `${f.sign}${f.value.toLocaleString()}` : "0"}</Box>
                  </Box>
                </ButtonBase>
              ))}
            </Box>
            {editingTile && byLines && (
              <FeeLineEditor
                key={editingTile.key}
                kind={editingTile.key}
                label={editingTile.label}
                current={editingTile.value}
                lines={feeLines}
                busy={feesMutation.isPending}
                onCancel={() => setEditing(null)}
                onSave={(line) => feesMutation.mutate({ id: invoiceId, data: { line } }, feeSaved)}
              />
            )}
            {editingTile && !byLines && (
              <Box data-testid={`fee-editor-${editingTile.key}`} sx={{ display: "flex", flexDirection: "column", gap: "9px" }}>
                <MoneyInput label={editingTile.label} value={Number(feeDraft) || 0} onChange={(v) => setFeeDraft(String(v))} />
                <NoteButtons onAdd={(n) => setFeeDraft(String((Number(feeDraft) || 0) + n))} />
                {discountEditNeedsReason && (
                  <ReasonChips
                    list="discount"
                    value={discountReason}
                    onChange={setDiscountReason}
                    required
                    error={!isReasonValid(discountReason, true)}
                    dayRate={dayRateOut}
                    onQuickAmount={(a) => setFeeDraft(String(a))}
                  />
                )}
                <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
                  <Button color="inherit" onClick={() => setEditing(null)} sx={{ minHeight: 44, fontWeight: 600 }}>
                    {t("common.cancel")}
                  </Button>
                  <Button
                    variant="contained"
                    disableElevation
                    onClick={saveFee}
                    disabled={feesMutation.isPending || (discountEditNeedsReason && !isReasonValid(discountReason, true))}
                    sx={{ minHeight: 44, fontWeight: 700 }}
                  >
                    {t("common.save")}
                  </Button>
                </Box>
              </Box>
            )}
          </Box>
        )}

        {isCompleted && feeLines.length > 0 && feeTiles.filter((f) => feeLines.some((l) => l.kind === f.key)).map((f) => (
          <Box key={f.key}>
            <Typography sx={{ fontWeight: 800, fontSize: 14, mb: "4px" }}>{f.label}</Typography>
            <FeeLineList lines={feeLines} kind={f.key} />
          </Box>
        ))}

        {/* the document kept at the shop */}
        {(everKept || (!isCompleted && canPlan("invoices.held_id"))) && (
          <Box data-testid="held-document-card" data-state={idHeld ? "kept" : everKept ? "returned" : "none"} sx={{ display: "flex", alignItems: "center", gap: "10px", p: "10px", borderRadius: "14px", border: "1px solid", borderColor: "divider" }}>
            <Icon name={docInfo.type ? DOC_ICONS[docInfo.type] : "nic"} size={32} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontWeight: 800 }}>{docName}</Typography>
              <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
                {idHeld ? t("invoices.status3.weHave") : everKept ? t("invoices.status3.givenBack") : t("invoices.status3.noneKept")}
                {docInfo.legacyFallback ? ` · ${t("invoices.VisualPanel.doc.typeNotRecorded")}` : ""}
              </Typography>
            </Box>
            {!isCompleted && (idHeld || canPlan("invoices.held_id")) && (
              <Switch
                checked={idHeld}
                disabled={vaultMutation.isPending}
                onChange={() => (idHeld ? setGiveBackOpen(true) : toggleDoc())}
                slotProps={{ input: { role: "switch", "aria-label": idHeld ? t("invoices.VisualPanel.doc.giveBackBtn") : t("invoices.VisualPanel.doc.keepAgainBtn") } }}
              />
            )}
          </Box>
        )}

        <Payments
          invoice={invoice}
          onCancel={
            !isCompleted && canEdit && !billLocked && canPlan("invoices.undo_payment")
              ? (row) => {
                  setVoidReason(null);
                  setVoidTarget({ id: row.paymentId as number, amount: row.amount, method: row.method });
                }
              : undefined
          }
          onUndo={!isCompleted && canEdit && canPlan("invoices.undo_payment") ? setUndoTarget : undefined}
        />
        {billLocked && canEdit && (
          <Typography data-testid="print-locked" sx={{ fontSize: 13, fontWeight: 700, color: "text.secondary", display: "flex", alignItems: "center", gap: "6px" }}>
            <Icon name="print" size={18} />
            {t("invoices.pay.printLocked")}
          </Typography>
        )}

        {/* print, send, history, more */}
        <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
          <ButtonBase focusRipple data-testid="print-bill-btn" disabled={printing.busy} onClick={() => printing.print({ invoice })} sx={{ ...TILE, flex: "1 1 120px", justifyContent: "center", fontWeight: 800, fontSize: 14 }}>
            <Icon name={printing.icon} size={24} />
            <span aria-live="polite">{printing.label}</span>
          </ButtonBase>
          {invoice.bill_kind !== "sale" && (
            <BillSignatureButton invoiceId={Number(invoiceId)}>
              {({ signed, label, onClick }) => (
                <Tooltip describeChild title={t("invoices.billPrint.signHint")}>
                  <ButtonBase focusRipple data-testid="sign-bill-btn" onClick={onClick} sx={{ ...TILE, flex: "1 1 104px", justifyContent: "center", fontWeight: 800, fontSize: 14, ...(signed && { color: "var(--gg-good, #047857)" }) }}>
                    <Icon name={signed ? "ok" : "sign"} size={24} />
                    {label}
                  </ButtonBase>
                </Tooltip>
              )}
            </BillSignatureButton>
          )}
          <WhatsAppButton invoiceId={invoiceId} templateKey={suggestedTemplate(invoice.status)} size="medium" />
          <Tooltip title={t("invoices.FinancialPanel.more")}>
            <IconButton onClick={(e) => setMenuAnchor(e.currentTarget)} aria-label={t("invoices.FinancialPanel.more")} sx={{ width: 44, height: 44, border: "1px solid", borderColor: "divider", borderRadius: "10px" }}>
              <Badge badgeContent={newActivity} color="warning" max={99} sx={num}>
                <Icon name="more" size={22} />
              </Badge>
            </IconButton>
          </Tooltip>

          <Menu
            anchorEl={menuAnchor}
            open={!!menuAnchor}
            onClose={() => setMenuAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
          >
            <MenuItem data-testid="bill-preview-item" onClick={fromMenu(setPreviewOpen)} sx={MENU_ITEM}>
              <ListItemIcon>
                <Icon name="find" size={22} />
              </ListItemIcon>
              {t("invoices.billPrint.preview")}
            </MenuItem>
            <MenuItem data-testid="print-with-note" onClick={fromMenu(setNoteOpen)} sx={MENU_ITEM}>
              <ListItemIcon>
                <Icon name="print" size={22} />
              </ListItemIcon>
              {t("invoices.billPrint.withNote")}
            </MenuItem>
            <MenuItem data-testid="bill-activity-item" onClick={fromMenu(setActivityOpen)} sx={MENU_ITEM}>
              <ListItemIcon>
                <Icon name="list" size={22} />
              </ListItemIcon>
              <Box component="span" sx={{ flex: 1 }}>{t("activity.billActivityTitle")}</Box>
              {newActivity > 0 && <Badge badgeContent={newActivity} color="warning" max={99} sx={{ ml: 3, mr: 1, ...num }} />}
            </MenuItem>
            {canPlan("invoices.print_history") && <Can perform="invoice:print_log:view">
              <MenuItem data-testid="print-history-item" onClick={fromMenu(setHistoryOpen)} sx={MENU_ITEM}>
                <ListItemIcon>
                  <Icon name="clock" size={22} />
                </ListItemIcon>
                <Box component="span" sx={{ flex: 1 }}>{t("invoices.ManageInvoiceViews.viewBillPrintHistory")}</Box>
                {printCount > 0 && <Box component="span" sx={{ ml: 3, color: "text.secondary", fontWeight: 700, ...num }}>{printCount}×</Box>}
              </MenuItem>
            </Can>}
            {!billLocked && canPlan("invoices.delete") && <Can perform={["invoice:delete", "invoice:delete:any"]}>
              <MenuItem onClick={fromMenu(setDeleteOpen)} sx={{ ...MENU_ITEM, color: "error.main" }}>
                <ListItemIcon>
                  <DeleteOutlinedIcon fontSize="small" color="error" />
                </ListItemIcon>
                {t("invoices.delete.button")}
              </MenuItem>
            </Can>}
          </Menu>
        </Box>
      </Box>

      {/* finish, or open again */}
      <Box sx={{ flexShrink: 0, p: "12px", borderTop: "1px solid", borderColor: "divider", display: "flex", flexDirection: "column", gap: "7px" }}>
        {isCompleted ? (
          <Typography sx={{ fontSize: 14, fontWeight: 700, color: "var(--gg-good, #047857)", display: "flex", alignItems: "center", gap: "6px" }}>
            <Icon name="ok" size={18} />
            {t("invoices.FinancialPanel.invoiceClosed")}
          </Typography>
        ) : (
          blockers.map((b) => (
            <Typography key={b} data-testid="finish-blocker" sx={{ fontSize: 13, fontWeight: 700, color: "var(--gg-warn, #B45309)", ...num }}>
              {b}
            </Typography>
          ))
        )}
        <Box sx={{ display: "flex" }}>
          {isCompleted ? canEdit && canPlan("invoices.reopen") && (
            <BigAction tone="soft" data-testid="reopen-btn" label={t("invoices.pay.openAgain")} disabled={reopenMutation.isPending} onClick={reopen} />
          ) : (
            <BigAction data-testid="finish-btn" icons={[<Icon key="ok" name="ok" size={26} />]} label={t("invoices.pay.finish")} disabled={!canComplete} onClick={() => setConfirmOpen(true)} />
          )}
        </Box>
      </Box>

      <GiveBackDocDialog invoice={invoice} open={giveBackOpen} onClose={() => setGiveBackOpen(false)} onConfirm={toggleDoc} />
      <UndoPaymentDialog
        invoiceId={invoiceId}
        payment={undoTarget}
        onClose={() => setUndoTarget(null)}
        onRestored={() => {
          setUndoTarget(null);
          showToast(t("invoices.pay.restoredToast"), "success");
        }}
      />

      {/* Confirm close dialog */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth="xs" fullWidth aria-labelledby="finish-bill-title" slotProps={{ paper: dialogPaper }}>
        <DialogHead id="finish-bill-title" picture={<Icon name="ok" size={30} />} title={t("invoices.FinancialPanel.confirmTitle", { id: invoiceId })} />
        <DialogContent>
          <Typography sx={{ fontSize: 14, color: "text.secondary", lineHeight: 1.45 }}>{t("invoices.FinancialPanel.confirmBody")}</Typography>
          {idHeld && (
            <FormControlLabel
              sx={{ mt: 1.5, mx: 0, width: "100%", minHeight: 52, px: "6px", borderRadius: "12px", bgcolor: "surface.muted", fontWeight: 700 }}
              control={<Checkbox checked={releaseId} onChange={(e) => setReleaseId(e.target.checked)} />}
              label={t("invoices.FinancialPanel.releaseIdToo")}
            />
          )}
        </DialogContent>
        <DialogActions sx={dialogFoot}>
          <NoButton onClick={() => setConfirmOpen(false)}>{t("invoices.pay.no")}</NoButton>
          <BigAction tone="in" label={t("invoices.FinancialPanel.complete")} onClick={complete} disabled={completeMutation.isPending} sx={{ fontSize: 17, whiteSpace: "normal" }} />
        </DialogActions>
      </Dialog>

      {noteOpen && (
        <PrintNoteDialog
          onClose={() => setNoteOpen(false)}
          onPrint={(note) => {
            setNoteOpen(false);
            printing.print({ invoice, note });
          }}
        />
      )}
      {previewOpen && <BillPreviewDialog invoice={invoice} onClose={() => setPreviewOpen(false)} />}
      {activityOpen && <BillActivityDialog events={activityEvents} invoiceNumber={`INV-${invoiceId}`} onClose={() => setActivityOpen(false)} />}
      <InvoicePrintHistoryDialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        invoiceId={invoiceId}
        invoiceNumber={invoice.invoice_number || `INV-${invoiceId}`}
      />
      <DeleteInvoiceDialog open={deleteOpen} onClose={() => setDeleteOpen(false)} invoice={invoice} onDeleted={onInvoiceDeleted} />

      {/* Cancel a payment */}
      <Dialog open={!!voidTarget} onClose={() => setVoidTarget(null)} maxWidth="xs" fullWidth aria-labelledby="cancel-payment-title" slotProps={{ paper: dialogPaper }}>
        <DialogHead id="cancel-payment-title" title={t("invoices.pay.cancelPayment")} closeLabel={t("common.close")} onClose={() => setVoidTarget(null)} />
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {voidTarget && (
            <Box sx={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: 800, fontSize: 18, fontVariantNumeric: "tabular-nums" }}>
              <Icon name={methodIcon(voidTarget.method)} size={28} />
              <Box component="span" sx={{ flex: 1 }}>{methodName(voidTarget.method)}</Box>
              <Box component="b" data-testid="cancel-amount" sx={{ fontSize: 24 }}>{signed(voidTarget.amount).replace(/^([+−])/, "$1Rs. ")}</Box>
            </Box>
          )}
          <ReasonChips list="void" value={voidReason} onChange={setVoidReason} required error={!isReasonValid(voidReason, true)} />
        </DialogContent>
        <DialogActions sx={dialogFoot}>
          <NoButton onClick={() => setVoidTarget(null)}>{t("invoices.pay.no")}</NoButton>
          <BigAction
            tone="out"
            label={t("invoices.pay.cancelPayment")}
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
                  onError: (err: any) => showToast(paymentErrorText(err, t), "error"),
                },
              );
            }}
            sx={{ fontSize: 17, whiteSpace: "normal" }}
          />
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
