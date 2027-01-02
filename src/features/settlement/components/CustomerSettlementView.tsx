import { useFeature } from "@/features/plan/usePlan";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography, useMediaQuery, useTheme } from "@mui/material";
import { useTranslation } from "react-i18next";
import type { Pose } from "@/features/gee/Gee";
import { isFutureWhen, isNowWhen, todayLocalStr, whenMoment } from "@/lib/dates";
import { useAuthStore } from "@/stores/useAuthStore";
import { useInvoiceDetails } from "@/features/invoices/hooks/useInvoiceHooks";
import { ReadOnlyInvoiceModal } from "@/features/invoices/components/ReadOnlyInvoiceModal";
import { isReasonValid } from "@/components/ui/ReasonChips";
import type { ReasonValue } from "@/features/activity/types";
import {
  useCommitSettlement,
  useCompleteSettlementBills,
  useCustomerOpenBills,
  useDebouncedSettlementPreview,
  useSettlementOverview,
} from "../hooks/useSettlementHooks";
import { conflictPreviewOf } from "../api/normalizeSettlement";
import type {
  LeftoverMode,
  OpenBillsDatePreset,
  OpenBillsFilter,
  OpenBillsSort,
  PreviewBill,
  QueueRule,
  SavedSettlement,
  SettlementDiscountInput,
  SettlementPaymentInput,
  SettlementPreview,
  SettlementPreviewRequest,
  SettlementReturnInput,
  SplitRule,
} from "../types";
import { shareMoney, splitEvenly } from "../lib/shareMoney";
import { billNo, fmtLkr, machineName } from "../lib/format";
import { SettlementStepBar, type SettlementStep } from "./SettlementStepBar";
import { SettlementCustomerStep, getCustomerDisplayName } from "./SettlementCustomerStep";
import { SettlementBillsStep, type SettledOpenBill } from "./SettlementBillsStep";
import { SettlementMachinesStep, type MachineRow, type ReturnDraft } from "./SettlementMachinesStep";
import { SettlementPaymentStep, type PaymentBillView, type SecondMethod } from "./SettlementPaymentStep";
import { SettlementReviewStep } from "./SettlementReviewStep";
import { SettlementReceiptDialog, buildSettlementWhatsAppText, openWhatsApp } from "./SettlementReceiptDialog";

interface CustomerSettlementViewProps {
  initialCustomerId?: number;
  showToast?: (message: string, severity?: "error" | "success" | "warning", gee?: Pose) => void;
}

const makeIdempotencyKey = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? `settle-${crypto.randomUUID()}`
    : `settle-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const near0 = (n: number) => Math.abs(n) < 0.005;

/** Damaged units go on the placed lines in order. */
const toReturnsInput = (returns: Record<number, ReturnDraft>): SettlementReturnInput[] =>
  Object.entries(returns)
    .filter(([, d]) => d.qty > 0)
    .map(([eq, d]) => {
      const out: SettlementReturnInput = { equipment_id: Number(eq), qty: d.qty, damaged_qty: Math.min(d.damaged, d.qty) };
      if (d.placement) {
        let bad = out.damaged_qty;
        const placement = Object.entries(d.placement)
          .filter(([, q]) => q > 0)
          .map(([line, q]) => {
            const dq = Math.min(bad, q);
            bad -= dq;
            return { invoice_line_id: Number(line), qty: q, damaged_qty: dq };
          });
        if (placement.reduce((s, x) => s + x.qty, 0) === d.qty) out.placement = placement;
      }
      return out;
    });

export function CustomerSettlementView({ initialCustomerId, showToast }: CustomerSettlementViewProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("lg"));
  const discountOn = useFeature("invoices.discount");
  const canDiscount = useAuthStore((s) => (typeof s.hasPermission === "function" ? s.hasPermission("inventory_permission") : false));

  const [customerId, setCustomerId] = useState<number | null>(initialCustomerId ?? null);
  const [activeStep, setActiveStep] = useState<SettlementStep>(initialCustomerId ? 2 : 1);

  // Bills
  const [filter, setFilter] = useState<OpenBillsFilter>("payment_due");
  const [datePreset, setDatePreset] = useState<OpenBillsDatePreset>("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [equipmentFilterId, setEquipmentFilterId] = useState<number | null>(null);
  const [sort, setSort] = useState<OpenBillsSort>("oldest");
  const [pickedIds, setPickedIds] = useState<number[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [detailInvoiceId, setDetailInvoiceId] = useState<number | null>(null);
  const { data: detailInvoice } = useInvoiceDetails(detailInvoiceId);

  // Machines
  const [returns, setReturns] = useState<Record<number, ReturnDraft>>({});
  const [returnDate, setReturnDate] = useState(todayLocalStr());
  const [returnTime, setReturnTime] = useState("");
  const [returnDateReason, setReturnDateReason] = useState<ReasonValue | null>(null);
  const [splitRule, setSplitRule] = useState<SplitRule>("oldest_first");

  // Payment
  // "all" = Pay all: follows the current total until the cashier types a figure.
  const [typed, setTyped] = useState<number | "all" | null>(null);
  // "full" = this bill paid in full: follows its current owed_now (discounts, returns).
  const [pins, setPins] = useState<Record<number, number | "full">>({});
  const [method, setMethod] = useState<string>("Cash");
  const [second, setSecond] = useState<SecondMethod | null>(null);
  const [payDate, setPayDate] = useState(todayLocalStr());
  const [payTime, setPayTime] = useState("");
  const [payDateReason, setPayDateReason] = useState<ReasonValue | null>(null);
  const [useWallet, setUseWallet] = useState(false);
  const [leftoverMode, setLeftoverMode] = useState<LeftoverMode>("change");
  const [queueOrder, setQueueOrder] = useState<number[] | null>(null);
  const [queueRule, setQueueRule] = useState<QueueRule>("returned_first");
  const [discounts, setDiscounts] = useState<Record<number, SettlementDiscountInput>>({});

  // Save
  // One key per request content: a retry or a 409 re-confirm of the same request keeps it,
  // any change to the request gets a new one (so a timed-out save is never replayed for new input).
  const idempotencyKeyRef = useRef<{ key: string; content: string }>({ key: makeIdempotencyKey(), content: "" });
  const [saved, setSaved] = useState<SavedSettlement | null>(null);
  const [moved, setMoved] = useState<Record<number, string>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [completedIds, setCompletedIds] = useState<number[]>([]);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [askIdCard, setAskIdCard] = useState<SettledOpenBill | null>(null);

  const resetDraft = useCallback(() => {
    setPickedIds([]);
    setNotice(null);
    setReturns({});
    setReturnDate(todayLocalStr());
    setReturnTime("");
    setReturnDateReason(null);
    setSplitRule("oldest_first");
    setTyped(null);
    setPins({});
    setMethod("Cash");
    setSecond(null);
    setPayDate(todayLocalStr());
    setPayTime("");
    setPayDateReason(null);
    setUseWallet(false);
    setLeftoverMode("change");
    setQueueOrder(null);
    setQueueRule("returned_first");
    setDiscounts({});
    setSaved(null);
    setMoved({});
    setSaveError(null);
    setCompletedIds([]);
    setReceiptOpen(false);
    idempotencyKeyRef.current = { key: makeIdempotencyKey(), content: "" };
  }, []);

  const handleSelectCustomer = useCallback(
    (nextId: number | null) => {
      resetDraft();
      setBasePreview(null);
      setCustomerId(nextId);
      setActiveStep(nextId ? 2 : 1);
    },
    [resetDraft],
  );

  useEffect(() => {
    if (initialCustomerId && initialCustomerId !== customerId) handleSelectCustomer(initialCustomerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCustomerId]);

  // ── Queries ──
  const { data: overview, isLoading: overviewLoading } = useSettlementOverview(customerId);
  const openParams = useMemo(
    () => ({
      filter,
      date_preset: datePreset,
      ...(datePreset === "custom" && customFrom ? { from: customFrom } : {}),
      ...(datePreset === "custom" && customTo ? { to: customTo } : {}),
      ...(equipmentFilterId ? { equipment_id: equipmentFilterId } : {}),
      sort,
      limit: 30,
    }),
    [filter, datePreset, customFrom, customTo, equipmentFilterId, sort],
  );
  const open = useCustomerOpenBills(customerId, openParams);
  const credit = overview?.customer.deposit_balance ?? 0;
  const ageDays = useMemo(() => Object.fromEntries((overview?.bills_bar ?? []).map((b) => [b.invoice_id, b.age_days])), [overview]);

  // ── The preview we last got back (bills, owed now, order, lines). Kept while a newer one loads. ──
  const [basePreview, setBasePreview] = useState<SettlementPreview | null>(null);
  const allBills: PreviewBill[] = useMemo(() => basePreview?.bills ?? [], [basePreview]);

  const orderedBills = useMemo(() => {
    const bills = [...allBills];
    if (queueOrder) {
      const rank = new Map(queueOrder.map((id, i) => [id, i]));
      return bills.sort((a, b) => (rank.get(a.invoice_id) ?? 1e9) - (rank.get(b.invoice_id) ?? 1e9) || a.queue_position - b.queue_position);
    }
    if (queueRule === "biggest_first") return bills.sort((a, b) => b.owed_now - a.owed_now || a.queue_position - b.queue_position);
    return bills;
  }, [allBills, queueOrder, queueRule]);

  const owedTotal = useMemo(() => orderedBills.reduce((s, b) => s + Math.round(b.owed_now * 100), 0) / 100, [orderedBills]);
  // Pins resolved against the bills as they are now: "full" follows owed_now, typed figures are
  // capped at it, bills that left the scope or owe nothing are dropped.
  const resolvedPins = useMemo(() => {
    const out: Record<number, number> = {};
    for (const b of orderedBills) {
      const pin = pins[b.invoice_id];
      if (pin === undefined || b.owed_now <= 0.005) continue;
      out[b.invoice_id] = pin === "full" ? b.owed_now : Math.min(Math.max(0, pin), b.owed_now);
    }
    return out;
  }, [pins, orderedBills]);
  const pinsSum = Object.values(resolvedPins).reduce((s, v) => s + Math.round(v * 100), 0) / 100;
  const walletUse = useWallet
    ? Math.min(credit, typed === "all" ? owedTotal : typed !== null ? Math.max(0, owedTotal - typed) : pinsSum)
    : 0;
  const cash = typed === "all" ? Math.max(0, owedTotal - walletUse) : typed !== null ? typed : Math.max(0, pinsSum - walletUse);
  const pool = Math.round((cash + walletUse) * 100) / 100;
  const hasPins = Object.keys(resolvedPins).length > 0;
  const fixed = useMemo(
    () => (hasPins ? resolvedPins : queueRule === "split_evenly" && pool > 0 ? splitEvenly(orderedBills, pool) : {}),
    [hasPins, resolvedPins, queueRule, pool, orderedBills],
  );
  const clientShare = useMemo(() => shareMoney(orderedBills, pool, fixed), [orderedBills, pool, fixed]);

  const secondAmount = second ? Math.min(second.amount, cash) : 0;
  const backDatedPay = payDate < todayLocalStr();
  const returnsInput = useMemo(() => toReturnsInput(returns), [returns]);
  const backDatedReturn = returnDate < todayLocalStr() && returnsInput.length > 0;

  const request = useMemo<SettlementPreviewRequest | null>(() => {
    if (!customerId) return null;
    const payExtra = isNowWhen(payDate, payTime) ? {} : { payment_date: whenMoment(payDate, payTime).toISOString(), ...(backDatedPay && payDateReason ? { date_reason: payDateReason } : {}) };
    const payments: SettlementPaymentInput[] = [];
    if (cash - secondAmount > 0) payments.push({ amount: Math.round((cash - secondAmount) * 100) / 100, method, ...payExtra });
    if (secondAmount > 0 && second) payments.push({ amount: secondAmount, method: second.method, ...payExtra });
    const sendOrder = queueOrder ?? (queueRule === "biggest_first" && orderedBills.length > 1 ? orderedBills.map((b) => b.invoice_id) : null);
    const discountList = Object.values(discounts);
    return {
      ...(pickedIds.length > 0 ? { invoice_ids: [...pickedIds].sort((a, b) => a - b) } : {}),
      ...(returnsInput.length > 0 ? { returns: returnsInput } : {}),
      ...(returnsInput.length > 0 && !isNowWhen(returnDate, returnTime) ? { return_date: whenMoment(returnDate, returnTime).toISOString() } : {}),
      ...(backDatedReturn && returnDateReason ? { date_reason: returnDateReason } : {}),
      split_rule: splitRule,
      ...(payments.length > 0 ? { payments } : {}),
      ...(sendOrder ? { queue_order: sendOrder } : {}),
      ...(Object.keys(fixed).length > 0 && pool > 0 ? { bill_amounts: fixed } : {}),
      ...(discountList.length > 0 ? { discounts: discountList } : {}),
      leftover_mode: leftoverMode,
      ...(walletUse > 0 ? { use_wallet_amount: Math.round(walletUse * 100) / 100 } : {}),
    };
  }, [
    customerId, pickedIds, returnsInput, returnDate, returnTime, backDatedReturn, returnDateReason, splitRule, cash, secondAmount, second,
    method, backDatedPay, payDate, payTime, payDateReason, queueOrder, queueRule, orderedBills, fixed, pool, discounts, leftoverMode, walletUse,
  ]);

  const { preview, isCurrent, requestKey, setPreview, isUpdating, error: previewError } = useDebouncedSettlementPreview(
    customerId,
    request,
    Boolean(customerId && !saved),
  );
  useEffect(() => {
    if (preview) setBasePreview(preview);
  }, [preview]);

  const commit = useCommitSettlement(customerId);
  const completeBills = useCompleteSettlementBills(customerId);

  // ── Picks: drop returns for machines that are not on the ticked bills ──
  const applyPicks = (next: number[]) => {
    setPickedIds(next);
    setNotice(null);
    if (next.length === 0) return;
    const machines = overview?.machines_bar ?? [];
    const dropped: string[] = [];
    const keep: Record<number, ReturnDraft> = {};
    for (const [eq, d] of Object.entries(returns)) {
      const m = machines.find((x) => x.equipment_id === Number(eq));
      // A hand-made placement may point at bills that are no longer ticked: let the server place again.
      if (m && m.invoice_ids.some((id) => next.includes(id))) keep[Number(eq)] = { qty: d.qty, damaged: d.damaged };
      else dropped.push(m ? machineName(m, i18n.language) : `#${eq}`);
    }
    setReturns(keep);
    if (dropped.length) setNotice(t("settlement.bills.returnsDropped", { list: dropped.join(", ") }));
    setPins({});
    setQueueOrder(null);
  };

  // ── Derived for the steps ──
  const scopeBills = allBills;
  const nothingOut = basePreview ? basePreview.totals.machines_out_before === 0 : overview ? overview.summary.machines_out_count === 0 : false;
  const settledOpenBills: SettledOpenBill[] = allBills
    .filter((b) => near0(b.before.balance) && b.before.machines_out === 0 && !b.changed && !completedIds.includes(b.invoice_id))
    .map((b) => ({ invoice_id: b.invoice_id, id_card_held: b.id_card_held }));
  const scopeCount = scopeBills.filter((b) => b.before.balance > 0.005 || b.before.machines_out > 0).length || (overview?.summary.open_bills_count ?? 0);
  const scopeOwed = basePreview ? basePreview.totals.owed_before : overview?.summary.total_owed ?? 0;

  const machineRows: MachineRow[] = useMemo(() => {
    if (!basePreview) {
      return (overview?.machines_bar ?? []).map((m) => ({
        equipment_id: m.equipment_id,
        equipment_name: m.equipment_name,
        equipment_name_si: m.equipment_name_si,
        image_url: m.image_url,
        is_bulk_item: m.is_bulk_item,
        out: m.units_out,
        bills_count: m.bills_count,
        lines: [],
      }));
    }
    const rows = new Map<number, MachineRow>();
    for (const b of basePreview.bills) {
      for (const l of b.lines) {
        if (l.out_before <= 0) continue;
        const row =
          rows.get(l.equipment_id) ??
          ({
            equipment_id: l.equipment_id,
            equipment_name: l.equipment_name,
            equipment_name_si: l.equipment_name_si,
            image_url: l.image_url,
            is_bulk_item: l.is_bulk_item,
            out: 0,
            bills_count: 0,
            lines: [],
          } as MachineRow);
        row.out += l.out_before;
        row.lines.push({ line_id: l.line_id, invoice_id: b.invoice_id, out: l.out_before, placed: l.returned_qty });
        row.bills_count = new Set(row.lines.map((x) => x.invoice_id)).size;
        rows.set(l.equipment_id, row);
      }
    }
    return [...rows.values()];
  }, [basePreview, overview]);

  const paymentBills: PaymentBillView[] = orderedBills
    .filter((b) => b.owed_now > 0.005)
    .map((b, i) => ({
      bill: b,
      today: clientShare.applied.get(b.invoice_id) ?? 0,
      orderNo: queueOrder ? i + 1 : null,
      ageDays: ageDays[b.invoice_id] ?? null,
    }));

  // ── Payment handlers (prototype behaviour) ──
  const tapBill = (id: number) => {
    const bill = orderedBills.find((b) => b.invoice_id === id);
    if (!bill) return;
    const applied = clientShare.applied.get(id) ?? 0;
    setPins((prev) => {
      const next = { ...prev };
      if (near0(applied - bill.owed_now) && applied > 0) {
        if (typed === null) delete next[id];
        else next[id] = 0;
      } else next[id] = "full";
      return next;
    });
  };
  const setBillToday = (id: number, n: number | null) =>
    setPins((prev) => {
      const next = { ...prev };
      if (n === null && typed === null) delete next[id];
      else next[id] = n ?? 0;
      return next;
    });
  const reorder = (dragged: number, target: number) => {
    const ids = orderedBills.map((b) => b.invoice_id).filter((id) => id !== dragged);
    ids.splice(ids.indexOf(target), 0, dragged);
    setQueueOrder(ids);
  };
  const payFirst = (id: number) => setQueueOrder([id, ...orderedBills.map((b) => b.invoice_id).filter((x) => x !== id)]);

  // ── Validation and errors in plain words ──
  const blocked: string | null = (() => {
    if ((returnsInput.length > 0 && isFutureWhen(returnDate, returnTime)) || (cash > 0 && isFutureWhen(payDate, payTime))) return t("reasons.futureDateBlocked");
    if (previewError) return t("settlement.errors.preview", { message: previewError });
    if (backDatedReturn && !isReasonValid(returnDateReason)) return t("settlement.errors.returnReason");
    if (backDatedPay && cash > 0 && !isReasonValid(payDateReason)) return t("settlement.errors.payReason");
    return null;
  })();
  const nothingToSave = preview ? preview.totals.affected_bills_count === 0 : true;
  const canSave = Boolean(customerId && preview && isCurrent && !blocked && !commit.isPending && !nothingToSave);

  const handleSave = () => {
    if (!customerId || !preview || !request || !canSave) return;
    setSaveError(null);
    const content = JSON.stringify(request);
    if (idempotencyKeyRef.current.content !== content) idempotencyKeyRef.current = { key: makeIdempotencyKey(), content };
    const sentFor = preview;
    commit.mutate(
      { body: { ...request, preview_version: preview.preview_version }, idempotencyKey: idempotencyKeyRef.current.key },
      {
        onSuccess: (res) => {
          setSaved(res);
          setMoved({});
          showToast?.(t("settlement.review.savedToast"), "success", returnsInput.length > 0 ? "back" : "paid");
        },
        onError: (err: any) => {
          const fresh = conflictPreviewOf(err);
          if (fresh) {
            // Same Idempotency-Key on the retry: the 409 was not stored as a result.
            const words: Record<number, string> = {};
            for (const b of fresh.bills) {
              const old = sentFor.bills.find((x) => x.invoice_id === b.invoice_id);
              if (!old) words[b.invoice_id] = t("settlement.review.newBill", { bill: billNo(b.invoice_id) });
              else if (!near0(old.after.balance - b.after.balance) || !near0(old.owed_now - b.owed_now) || !near0(old.payment_applied - b.payment_applied)) {
                words[b.invoice_id] = t("settlement.review.movedWords", {
                  bill: billNo(b.invoice_id),
                  from: fmtLkr(old.after.balance),
                  to: fmtLkr(b.after.balance),
                });
              }
            }
            if (Object.keys(words).length === 0) words[0] = t("settlement.review.versionMoved");
            setMoved(words);
            setPreview(fresh, requestKey);
            return;
          }
          setSaveError(err?.message || t("settlement.review.saveFailed"));
        },
      },
    );
  };

  const closeBills = (ids: number[], releaseIdCard: boolean) =>
    completeBills.mutate(
      { invoice_ids: ids, release_id_card: releaseIdCard },
      {
        onSuccess: (res) => {
          setCompletedIds((prev) => [...new Set([...prev, ...res.completed_invoice_ids])]);
          showToast?.(t("settlement.review.closedToast", { count: res.completed_invoice_ids.length }), "success");
        },
        onError: (err: any) => showToast?.(err?.message || t("settlement.review.closeFailed"), "error"),
      },
    );
  const closeSettled = (b: SettledOpenBill) => (b.id_card_held ? setAskIdCard(b) : closeBills([b.invoice_id], false));

  const goNextFromBills = () => setActiveStep(nothingOut ? 4 : 3);
  const doneSteps: SettlementStep[] = [
    ...(customerId ? ([1] as SettlementStep[]) : []),
    ...(activeStep > 2 ? ([2] as SettlementStep[]) : []),
    ...(nothingOut || activeStep > 3 || returnsInput.length > 0 ? ([3] as SettlementStep[]) : []),
    ...(activeStep > 4 || (pool > 0 && activeStep !== 4) ? ([4] as SettlementStep[]) : []),
    ...(saved ? ([5] as SettlementStep[]) : []),
  ];

  const customerName = overview ? getCustomerDisplayName(overview.customer) : "";
  const showCard = isDesktop || activeStep <= 2 || !customerId;

  let content: React.ReactNode;
  if (!customerId) {
    content = (
      <Typography sx={{ color: "text.secondary", py: 6, textAlign: "center" }}>{t("settlement.selectCustomerPrompt")}</Typography>
    );
  } else if (activeStep <= 2) {
    content = (
      <SettlementBillsStep
        bills={open.bills}
        total={open.total}
        isLoading={open.isLoading}
        isFetchingMore={open.isFetchingMore}
        hasMore={open.hasMore}
        onLoadMore={open.loadMore}
        pickedIds={pickedIds}
        onTogglePick={(id) => applyPicks(pickedIds.includes(id) ? pickedIds.filter((x) => x !== id) : [...pickedIds, id])}
        onClearPicks={() => applyPicks([])}
        filter={filter}
        onFilterChange={setFilter}
        sort={sort}
        onSortChange={setSort}
        datePreset={datePreset}
        onDatePresetChange={setDatePreset}
        customFrom={customFrom}
        customTo={customTo}
        onCustomDateChange={(f, to) => {
          setCustomFrom(f);
          setCustomTo(to);
        }}
        machines={overview?.machines_bar ?? []}
        equipmentFilterId={equipmentFilterId}
        onEquipmentFilterChange={setEquipmentFilterId}
        onOpenBillDetail={setDetailInvoiceId}
        scopeCount={scopeCount}
        scopeOwed={scopeOwed}
        settledOpenBills={settledOpenBills}
        onCloseSettledBill={closeSettled}
        closingBill={completeBills.isPending}
        notice={notice}
        onNext={goNextFromBills}
        nextLabel={nothingOut ? t("settlement.bills.toPayment") : t("settlement.bills.toMachines")}
        nextDisabled={Boolean(previewError) || (!basePreview && isUpdating)}
      />
    );
  } else if (activeStep === 3) {
    content = (
      <SettlementMachinesStep
        machines={machineRows}
        returns={returns}
        onChangeReturn={(eq, d) => {
          // A new count drops a hand-made placement (the card sends it again only when it still fits).
          setReturns((prev) => {
            const next = { ...prev };
            if (!d) delete next[eq];
            else next[eq] = d;
            return next;
          });
          setPins({});
        }}
        onAllBack={() => setReturns(Object.fromEntries(machineRows.map((m) => [m.equipment_id, { qty: m.out, damaged: returns[m.equipment_id]?.damaged ?? 0 }])))}
        returnDate={returnDate}
        returnTime={returnTime}
        onChangeReturnDate={(d, time) => {
          setReturnDate(d);
          setReturnTime(time);
        }}
        dateReason={returnDateReason}
        onChangeDateReason={setReturnDateReason}
        cheaper={basePreview?.cheaper ?? { available: false, saving: 0 }}
        splitRule={splitRule}
        onChangeSplitRule={setSplitRule}
        pickedCount={pickedIds.length}
        onShowAllBills={() => applyPicks([])}
        nothingOut={nothingOut}
        error={blocked}
        onNext={() => setActiveStep(4)}
        nextDisabled={Boolean(previewError)}
      />
    );
  } else if (activeStep === 4) {
    content = (
      <SettlementPaymentStep
        bills={paymentBills}
        amount={typed !== null && typed !== "all" ? typed : cash > 0 ? cash : null}
        onAmountChange={(n) => {
          setTyped(n);
          setPins({});
        }}
        method={method}
        onMethodChange={setMethod}
        second={second}
        onSecondChange={setSecond}
        payDate={payDate}
        payTime={payTime}
        onPayDateChange={(d, time) => {
          setPayDate(d);
          setPayTime(time);
        }}
        payDateReason={payDateReason}
        onPayDateReasonChange={setPayDateReason}
        owedTotal={owedTotal}
        onPayAll={() => {
          setPins({});
          setTyped("all");
        }}
        credit={credit}
        useWallet={useWallet}
        onUseWalletChange={setUseWallet}
        walletUsed={walletUse}
        onTapBill={tapBill}
        onBillToday={setBillToday}
        onPayFirst={payFirst}
        onReorder={reorder}
        queueRule={queueRule}
        onQueueRuleChange={(r) => {
          setQueueRule(r);
          setQueueOrder(null);
        }}
        discounts={discounts}
        onDiscountChange={(id, d) =>
          setDiscounts((prev) => {
            const next = { ...prev };
            if (d) next[id] = d;
            else delete next[id];
            return next;
          })
        }
        canDiscount={canDiscount && discountOn}
        onViewBill={setDetailInvoiceId}
        toPay={owedTotal}
        leftAfter={Math.max(0, owedTotal - clientShare.total_applied)}
        change={clientShare.leftover}
        leftoverMode={leftoverMode}
        onLeftoverModeChange={setLeftoverMode}
        error={blocked}
        onCheck={() => setActiveStep(5)}
        checkDisabled={Boolean(previewError)}
      />
    );
  } else {
    content = (
      <SettlementReviewStep
        preview={preview}
        saved={saved}
        moved={moved}
        ageDays={ageDays}
        isSaving={commit.isPending}
        canSave={canSave}
        blockedReason={blocked ?? (isUpdating ? null : nothingToSave && preview ? t("settlement.errors.nothingToSave") : null)}
        saveError={saveError}
        onSave={handleSave}
        onOpenReceipt={() => setReceiptOpen(true)}
        onWhatsApp={() => saved && openWhatsApp(overview?.customer.phone_number, buildSettlementWhatsAppText(saved, t, i18n.language.startsWith("si") ? "si" : "en"))}
        onCloseBills={closeBills}
        isClosing={completeBills.isPending}
        completedIds={completedIds}
        settledOpenBills={settledOpenBills}
        onCloseSettledBill={closeSettled}
        onNextCustomer={() => handleSelectCustomer(null)}
        onAnother={() => {
          resetDraft();
          setActiveStep(2);
        }}
      />
    );
  }

  return (
    <Box
      data-testid="customer-settlement-view"
      sx={{ display: "flex", flexDirection: { xs: "column", lg: "row" }, gap: { xs: 1.5, lg: 2.5 }, height: { lg: "100%" }, minHeight: { lg: 0 }, px: { xs: 0, sm: 0.5 } }}
    >
      {showCard ? (
        <Box sx={{ width: { xs: "100%", lg: 340 }, flexShrink: 0, minHeight: 0, overflowY: { lg: "auto" }, pt: { lg: 0.5 } }}>
          <SettlementCustomerStep selectedCustomerId={customerId} onSelectCustomer={handleSelectCustomer} overview={overview} isOverviewLoading={overviewLoading} />
        </Box>
      ) : (
        <Typography sx={{ fontSize: 14, fontWeight: 600, px: 0.5, overflowWrap: "anywhere" }}>
          {customerName}
          {overview && overview.summary.total_owed > 0 ? ` · ${fmtLkr(overview.summary.total_owed)}` : ""}
        </Typography>
      )}
      <Box
        component="main"
        sx={{ flex: 1, minWidth: 0, minHeight: { lg: 0 }, display: "flex", flexDirection: "column", gap: 1.5, overflowY: { lg: "auto" }, pr: { lg: 0.5 } }}
      >
        <SettlementStepBar activeStep={activeStep} onSelectStep={setActiveStep} hasCustomer={Boolean(customerId)} doneSteps={doneSteps} isUpdating={isUpdating} />
        {content}
      </Box>

      <ReadOnlyInvoiceModal open={Boolean(detailInvoiceId)} onClose={() => setDetailInvoiceId(null)} invoice={detailInvoice ?? null} />
      <SettlementReceiptDialog open={receiptOpen} onClose={() => setReceiptOpen(false)} settlement={saved} />
      <Dialog open={Boolean(askIdCard)} onClose={() => setAskIdCard(null)}>
        <DialogTitle sx={{ fontSize: 17, fontWeight: 700 }}>{askIdCard ? t("settlement.idCard.title", { bill: billNo(askIdCard.invoice_id) }) : ""}</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 14 }}>{t("settlement.idCard.body")}</Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              if (askIdCard) closeBills([askIdCard.invoice_id], false);
              setAskIdCard(null);
            }}
          >
            {t("settlement.idCard.keep")}
          </Button>
          <Button
            variant="contained"
            data-testid="settlement-idcard-give-back"
            onClick={() => {
              if (askIdCard) closeBills([askIdCard.invoice_id], true);
              setAskIdCard(null);
            }}
          >
            {t("settlement.idCard.giveBack")}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
