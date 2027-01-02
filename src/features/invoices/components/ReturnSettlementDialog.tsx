import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions, Box, Typography, Button, ButtonBase, CircularProgress, Switch, useMediaQuery, useTheme } from "@mui/material";
import { BigAction, Icon, LetterFace, type IconName } from "@/components/ui/pictures";
import { equipmentName } from "@/lib/equipmentName";
import { formatCustomerDisplayName, resolveHeldDocument } from "./visual/heldDocument";
import { DOC_ICONS } from "./billWindow/BillMoney";
import { useProcessReturn } from "../hooks/useInvoiceHooks";
import { HandoverLine, HandoverLineCard } from "./HandoverLineCard";
import { invoiceTotals } from "../lib/invoiceTotals";
import { formatDateTime, isFutureWhen, isNowWhen, todayLocalStr, whenMoment } from "@/lib/dates";
import { WhenFields } from "@/components/ui/WhenFields";
import { chargeableLateDays, elapsedDays, graceMinutesOf, isOpenEnded, lineOutAt, openEndedExtraDays, toYmd } from "../lib/lineCost";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { ReasonChips, isReasonValid } from "@/components/ui/ReasonChips";
import type { ReasonValue } from "@/features/activity/types";
import { useReturnDatePreview } from "@/features/activity/hooks/useActivityHooks";

// ─── Extra-day engine (mirrors backend `processReturn`) ────────────────────────
// A tracked line is charged only for days AFTER its due date that are also past the paid minimum
// period (`chargeableLateDays`). A line dispatched with no return date
// was priced for 1 day, so it is charged for every day out beyond what its price already covers.
type DayLine = Pick<HandoverLine, "track_overdue" | "expected_return"> & Partial<Pick<HandoverLine, "borrow_date" | "min_days" | "open_ended" | "out_at" | "grace_minutes">>;

/** The moment of this handover: now when it is today, otherwise the picked day at the current time of day. */
export const handoverMoment = (handoverDate: string, now: Date = new Date()): Date => {
  if (!handoverDate || handoverDate === todayLocalStr()) return now;
  const [y, m, d] = handoverDate.split("-").map(Number);
  return new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds());
};

/** Days this handover is charged for: days late (tracked line) or extra days out (no-return-date line). */
export const calcDaysLate = (line: DayLine, handoverDate: string, now?: Date): number => {
  if (!handoverDate) return 0;
  if (line.open_ended) {
    // Elapsed time, rounded up, when the bill's time is known (29 hours = 2 days); calendar dates otherwise.
    if (line.out_at) return Math.max(0, elapsedDays(new Date(line.out_at), handoverMoment(handoverDate, now), line.grace_minutes || 0) - Math.max(1, line.min_days || 1));
    return line.borrow_date ? openEndedExtraDays(toYmd(line.borrow_date), handoverDate, line.min_days || 1) : 0;
  }
  if (line.track_overdue === false || !line.expected_return) return 0;
  // Days past the due date, but never days still inside the paid minimum period.
  return chargeableLateDays(toYmd(line.borrow_date), toYmd(line.expected_return), handoverDate, line.min_days || 1);
};

export const calcLateFee = (line: HandoverLine, handoverDate: string, now?: Date): number =>
  calcDaysLate(line, handoverDate, now) * (line.locked_extra_rate || 0) * (line.good_qty + line.defective_qty);
// ──────────────────────────────────────────────────────────────────────────────

const money = (n: number) => Number(n.toFixed(2)).toLocaleString(undefined, { maximumFractionDigits: 2 });

export function ReturnSettlementDialog({ open, onClose, invoice, showToast }: any) {
  const { t, i18n: i18nLive } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const returnMutation = useProcessReturn();

  // Only the cashier says the ID went back: it starts as "we still have it".
  const [releaseId, setReleaseId] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [handoverDate, setHandoverDate] = useState(todayLocalStr());
  const [handoverTime, setHandoverTime] = useState("");
  const [dateReason, setDateReason] = useState<ReasonValue | null>(null);
  const [lines, setLines] = useState<HandoverLine[]>([]);

  // Start fresh every time the dialog opens (and only then — a background refetch must not wipe what was typed).
  useEffect(() => {
    if (!open || !invoice) return;
    const rawLines = invoice.InvoiceLines || invoice.invoice_lines || invoice.lines || [];
    const active = rawLines.filter(
      (l: any) => l.line_status === "Active" || l.status === "Active" || (!l.line_status && l.status !== "Returned"),
    );
    setLines(
      active.map((line: any) => {
        const alreadyReturned = (line.good_returned_qty || 0) + (line.defective_returned_qty || 0);
        const remaining = line.borrow_quantity - alreadyReturned;
        const wasTracked = line.track_overdue !== false;
        return {
          line_id: line.line_id,
          equipment_name: line.Equipment?.equipment_name || i18n.t("invoices.ReturnSettlementDialog.unknownItem"),
          borrow_qty: line.borrow_quantity,
          remaining_qty: remaining,
          locked_extra_rate: Number(line.locked_extra_daily_rate) || 0,
          expected_return: line.expected_return_date,
          borrow_date: line.borrow_date,
          min_days: Number(line.locked_minimum_days) || 1,
          open_ended: isOpenEnded(line),
          accrued_charge: Number(line.accrued_charge) || 0,
          out_at: lineOutAt(line, invoice.issued_date || invoice.createdAt)?.toISOString(),
          grace_minutes: graceMinutesOf(line),
          track_overdue: wasTracked,
          // frozen: was this line tracked when the handover started? (decides whether "waive" can be offered)
          _orig_tracked: wasTracked,
          good_qty: remaining, // default = everything comes back in good condition
          defective_qty: 0,
        };
      }),
    );
    setReleaseId(false);
    setHandoverDate(todayLocalStr());
    setHandoverTime("");
    setDateReason(null);
    setDateOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, invoice?.invoice_id]);

  const patchLine = (id: number, updates: Partial<HandoverLine>) =>
    setLines((prev) => prev.map((l) => (l.line_id === id ? { ...l, ...updates } : l)));

  const returnEverything = () => setLines((prev) => prev.map((l) => ({ ...l, good_qty: l.remaining_qty - l.defective_qty })));

  const moment = whenMoment(handoverDate, handoverTime);
  // Days on a line with no due date are ordinary rental ("extra days"); only days past a set due date are a late fee.
  const totalLateFees = useMemo(() => lines.reduce((s, l) => s + (l.open_ended ? 0 : calcLateFee(l, handoverDate, moment)), 0), [lines, handoverDate, handoverTime]);
  const totalExtraDays = useMemo(() => lines.reduce((s, l) => s + (l.open_ended ? calcLateFee(l, handoverDate, moment) : 0), 0), [lines, handoverDate, handoverTime]);
  const totalReturning = lines.reduce((s, l) => s + l.good_qty + l.defective_qty, 0);
  const totalRemaining = lines.reduce((s, l) => s + l.remaining_qty, 0);

  // What the customer still owes once these late fees are added.
  const paid = (invoice?.Payments || []).reduce((s: number, p: any) => s + Number(p.payment_amount || 0), 0);
  // Billed so far + the fees for what comes back now + the running charge of what stays out.
  const stayingOutCharge = lines.reduce(
    (s, l) => s + (l.remaining_qty > 0 ? ((l.accrued_charge || 0) * Math.max(0, l.remaining_qty - l.good_qty - l.defective_qty)) / l.remaining_qty : 0),
    0,
  );
  const todayStr = todayLocalStr();
  const isBackdated = Boolean(handoverDate && handoverDate < todayStr);
  const isFutureDate = isFutureWhen(handoverDate, handoverTime);
  const { data: returnPreview } = useReturnDatePreview(
    invoice?.invoice_id,
    handoverDate,
    handoverTime,
    open && totalReturning > 0 && !isFutureDate,
    useMemo(
      () => lines.map((l) => ({ line_id: l.line_id, good_qty: l.good_qty, defective_qty: l.defective_qty })),
      [lines],
    ),
  );
  // Unused days: the server works them out, so the box, the bill and Settle always agree.
  const earlyCredit = returnPreview?.early_credit ?? 0;
  const earlyOf = (lineId: number) => returnPreview?.early_lines?.find((e) => e.line_id === lineId && e.credit > 0);
  const after = Math.round((invoiceTotals(invoice).billed + totalLateFees + totalExtraDays + stayingOutCharge - earlyCredit - paid) * 100) / 100;
  const balanceAfter = Math.max(0, after);
  const giveBack = Math.max(0, -after);
  // The ID kept with this bill. The server hands it back only once everything is paid.
  const heldDoc = resolveHeldDocument(invoice);
  const paidAfter = balanceAfter < 0.005;
  const givingIdBack = heldDoc.held && paidAfter && releaseId;
  const canConfirm =
    !returnMutation.isPending &&
    totalReturning > 0 &&
    !isFutureDate &&
    (!isBackdated || isReasonValid(dateReason, true));

  const handleSubmit = () => {
    if (isFutureDate) return showToast(t("reasons.futureDateBlocked"), "error");
    if (isBackdated && !isReasonValid(dateReason, true)) {
      return showToast(t("reasons.selectReason"), "error");
    }
    const payload = {
      invoice_id: invoice.invoice_id,
      final_payment_amount: 0,
      release_id_card: givingIdBack,
      actual_return_date: handoverDate,
      ...(isBackdated && dateReason ? { date_reason: dateReason } : {}),
      lines_returned: lines.map((l) => ({ ...l, actual_return_date: handoverDate, actual_return_at: whenMoment(handoverDate, handoverTime).toISOString() })),
    };
    returnMutation.mutate(
      { id: invoice.invoice_id, data: payload },
      {
        onSuccess: () => {
          showToast(giveBack > 0 ? t("invoices.handover.doneGiveBack", { amount: money(giveBack) }) : t("invoices.ReturnSettlementDialog.handoverProcessedLedgerUpdated"), "success", "back");
          onClose();
        },
        onError: (err: any) =>
          showToast(err.response?.data?.message || err?.message || t("invoices.ReturnSettlementDialog.returnFailed"), "error"),
      },
    );
  };

  if (!invoice) return null;
  const faceName = formatCustomerDisplayName(invoice.Customer) || String(invoice.invoice_id);
  const rawLines: any[] = invoice.InvoiceLines || invoice.invoice_lines || invoice.lines || [];
  const equipmentOf = (lineId: number) => rawLines.find((l) => l.line_id === lineId)?.Equipment;
  const sumRow = (icon: IconName, amount: string, words: string, colour: string, testId?: string) => (
    <Box data-testid={testId} role="group" aria-label={words} title={words} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, color: colour, fontWeight: 800, fontSize: 18, fontVariantNumeric: "tabular-nums" }}>
      <Icon name={icon} size={22} />
      <span>{amount}</span>
    </Box>
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      fullScreen={isMobile}
      aria-labelledby="take-back-title"
      slotProps={{ paper: { sx: { borderRadius: { xs: 0, sm: "18px" }, boxShadow: "none", maxHeight: { xs: "100%", sm: "92dvh" } } } }}
    >
      <DialogTitle id="take-back-title" sx={{ display: "flex", alignItems: "center", gap: "10px", borderBottom: "1px solid", borderColor: "divider", p: "12px 16px" }}>
        <LetterFace name={faceName} seed={invoice.Customer?.customer_id} size={46} />
        <Typography component="span" sx={{ flex: 1, minWidth: 0, fontWeight: 800, fontSize: 19, fontVariantNumeric: "tabular-nums" }}>
          {t("invoices.ReturnSettlementDialog.equipmentHandoverInv", { invoice_id: invoice.invoice_id })}
        </Typography>
        <ButtonBase focusRipple aria-label={t("invoices.handover.handoverDate")} aria-expanded={dateOpen} onClick={() => setDateOpen(!dateOpen)} sx={{ minHeight: 44, px: "10px", gap: "7px", borderRadius: "10px", bgcolor: "surface.muted", fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
          <Icon name="cal" size={20} />
          {isNowWhen(handoverDate, handoverTime) ? t("time.now") : formatDateTime(moment.toISOString())}
        </ButtonBase>
      </DialogTitle>

      <DialogContent dividers sx={{ p: "12px" }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {dateOpen && (
            <WhenFields
              size="medium"
              date={handoverDate}
              time={handoverTime}
              dateLabel={t("invoices.handover.handoverDate")}
              onChange={(d, time) => {
                setHandoverDate(d);
                setHandoverTime(time);
              }}
            />
          )}

          {isBackdated && (
            <Box sx={{ border: "1px solid", borderColor: "divider", borderRadius: "14px", p: "12px", display: "flex", flexDirection: "column", gap: 1 }}>
              {returnPreview && returnPreview.difference > 0 && (
                <Typography data-testid="return-late-fee-diff" sx={{ fontSize: 14, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
                  {t("reasons.lateFeeLessThanToday", { amount: Number(returnPreview.difference).toLocaleString() })}
                </Typography>
              )}
              {returnPreview && returnPreview.extra_days_difference > 0 && (
                <Typography data-testid="return-extra-days-diff" sx={{ fontSize: 14, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
                  {t("reasons.extraDaysLessThanToday", { amount: Number(returnPreview.extra_days_difference).toLocaleString() })}
                </Typography>
              )}
              <ReasonChips list="backdate" value={dateReason} onChange={setDateReason} required surface="light" error={!isReasonValid(dateReason, true)} />
            </Box>
          )}

          {lines.length > 0 && totalReturning < totalRemaining && (
            <Box sx={{ display: "flex" }}>
              <BigAction tone="soft" data-testid="all-back" icons={[<Icon key="ok" name="ok" size={24} />]} label={t("invoices.status3.allBack")} onClick={returnEverything} sx={{ height: 48, fontSize: 16 }} />
            </Box>
          )}

          {lines.map((line) => (
            <HandoverLineCard
              key={line.line_id}
              line={line}
              shownName={equipmentName(equipmentOf(line.line_id), i18nLive.language) || line.equipment_name}
              imageUrl={equipmentOf(line.line_id)?.image_url}
              seed={rawLines.find((l) => l.line_id === line.line_id)?.equipment_id}
              daysLate={calcDaysLate(line, handoverDate, moment)}
              lateFee={calcLateFee(line, handoverDate, moment)}
              early={earlyOf(line.line_id)}
              onChange={(u) => patchLine(line.line_id, u)}
            />
          ))}

          {/* money */}
          <Box sx={{ border: "1px solid", borderColor: "divider", borderRadius: "14px", p: "12px", display: "flex", flexDirection: "column", gap: "9px" }}>
            {totalLateFees > 0 && sumRow("clock", `+${money(totalLateFees)}`, t("invoices.handover.inclLate", { fee: money(totalLateFees) }), "#B91C1C", "total-late")}
            {totalExtraDays > 0 && sumRow("cal", `+${money(totalExtraDays)}`, t("invoices.handover.inclExtraDays", { fee: money(totalExtraDays) }), "text.primary", "total-extra")}
            {earlyCredit > 0 && sumRow("cal", `−${money(earlyCredit)}`, t("invoices.handover.unusedDays", { amount: money(earlyCredit) }), "var(--gg-good, #047857)", "total-early")}
            <Box data-testid="balance-after" sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, color: balanceAfter > 0 || giveBack > 0 ? "var(--gg-bad, #B91C1C)" : "var(--gg-good, #047857)", fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
              <Box component="span" sx={{ display: "flex", alignItems: "center", gap: "8px", fontSize: giveBack > 0 ? 16 : 14 }}>
                {giveBack > 0 && <Icon name="drawerOut" size={28} />}
                {t(giveBack > 0 ? "invoices.handover.giveBack" : "invoices.handover.balanceAfter")}
              </Box>
              <Box component="b" sx={{ fontSize: 28 }}>{money(giveBack || balanceAfter)}</Box>
            </Box>
          </Box>

          {/* the ID kept at the shop */}
          {heldDoc.held && (
            <Box data-testid="take-back-id" sx={{ display: "flex", alignItems: "center", gap: "10px", p: "10px 12px", borderRadius: "14px", border: "2px solid", borderColor: givingIdBack ? "var(--gg-good, #047857)" : "var(--gg-warn, #B45309)" }}>
              <Icon name={heldDoc.type ? DOC_ICONS[heldDoc.type] : "nic"} size={32} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 800, fontSize: 15 }}>{t(givingIdBack ? "invoices.handover.idGiven" : "invoices.handover.idHere")}</Typography>
                <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
                  {t(!paidAfter ? "invoices.handover.idAfterPaid" : givingIdBack ? "invoices.handover.idGivenHint" : "invoices.handover.idHereHint")}
                </Typography>
              </Box>
              {paidAfter && (
                <Switch checked={releaseId} onChange={(e) => setReleaseId(e.target.checked)} color="success" slotProps={{ input: { role: "switch", "aria-label": t("orders.releaseId") } }} />
              )}
            </Box>
          )}
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: "12px", gap: 1, flexWrap: "wrap", "& > :not(style) ~ :not(style)": { ml: 0 } }}>
        {!canConfirm && !returnMutation.isPending && (
          <Typography sx={{ width: "100%", fontSize: 13, color: "var(--gg-warn, #B45309)", fontWeight: 700 }}>{t("invoices.handover.nothingToConfirm")}</Typography>
        )}
        <Button onClick={onClose} disabled={returnMutation.isPending} color="inherit" sx={{ fontWeight: 800, minHeight: 62, minWidth: 72, borderRadius: "12px", fontSize: 16 }}>
          {t("invoices.pay.no")}
        </Button>
        <BigAction
          data-testid="confirm-take-back"
          icons={[returnMutation.isPending ? <CircularProgress key="busy" size={22} color="inherit" /> : <Icon key="what" name="what" size={28} />]}
          label={t("invoices.pay.takeBack")}
          count={totalReturning}
          disabled={!canConfirm}
          onClick={handleSubmit}
        />
      </DialogActions>
    </Dialog>
  );
}
