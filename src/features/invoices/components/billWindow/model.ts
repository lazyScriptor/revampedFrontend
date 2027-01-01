// What the bill window shows, worked out from what the server stores. Nothing here is guessed: a
// time, a name or part of a price that is not stored (or does not add up) is left out.
import { analyseLine, daysBetween, dueDateOf, isOpenEnded, periodCharge, toYmd } from "@/features/invoices/lib/lineCost";
import { lineValueSoFar } from "@/features/invoices/lib/invoiceTotals";
import { returnTracesOf } from "@/features/invoices/lib/lineTimes";
import { formatLocalDate, todayLocalStr } from "@/lib/dates";

export const linesOf = (inv: any): any[] => inv?.InvoiceLines || inv?.invoice_lines || inv?.lines || [];
/** Every payment of the bill; cancelled ones (sent beside the valid ones) are marked. */
export const paymentsOf = (inv: any): any[] => [
  ...(inv?.Payments || inv?.payments || []),
  ...(inv?.CancelledPayments || []).map((p: any) => ({ ...p, is_voided: true })),
];
export const tracesOf = (inv: any): any[] => inv?.InvoiceTraces || inv?.invoice_traces || inv?.traces || [];

export const personName = (user: any): string =>
  user ? `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.name || user.username || "" : "";

const round = (n: number) => Math.round(n * 100) / 100;
const stampOf = (value: unknown): number => {
  const n = value ? new Date(String(value)).getTime() : NaN;
  return Number.isNaN(n) ? 0 : n;
};
const dayOf = (value: unknown): string => {
  if (!value) return "";
  const d = new Date(String(value));
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value)) || Number.isNaN(d.getTime()) ? toYmd(value) : formatLocalDate(d);
};
export const payloadOf = (trace: any): any => {
  const p = trace?.state_payload;
  if (typeof p !== "string") return p || {};
  try {
    return JSON.parse(p) || {};
  } catch {
    return {};
  }
};
const traceTime = (trace: any): string => String(trace?.occurred_at || trace?.createdAt || "");
const actionOf = (trace: any): string => String(trace?.event_action || "").toUpperCase();
/** Traces written in the same save carry (almost) the same moment. */
const near = (a: unknown, b: unknown, ms = 10_000) => {
  const x = stampOf(a);
  const y = stampOf(b);
  return x > 0 && y > 0 && Math.abs(x - y) <= ms;
};

/** When the machines of a line went out: the bill's time only when it is the same day. */
export const outAtOf = (inv: any, line: any): string => {
  const day = toYmd(line.borrow_date);
  const issued = inv?.issued_date || inv?.createdAt;
  if (issued && (!day || dayOf(issued) === day)) return String(issued);
  return day;
};

// ── Handovers ───────────────────────────────────────────────────────────────

export interface Handover {
  /** ISO moment, or a bare date when only the day is known, or "" when the day is not stored. */
  at: string;
  /** When it was typed in, if that was a different day. */
  enteredAt?: string;
  /** The moment the server recorded it (for matching activity events). */
  recordedAt?: string;
  /** The history record it came from: one handover can cover several lines. */
  traceId?: number;
  good: number;
  broken: number;
  by: string;
}

export function handoversFor(inv: any, line: any): Handover[] {
  // Handovers saved within the same second share a time; the record number says which was later.
  const traces = [...returnTracesOf(inv)].sort(
    (a, b) => stampOf(traceTime(a)) - stampOf(traceTime(b)) || (Number(a.trace_id) || 0) - (Number(b.trace_id) || 0),
  );
  const found: { h: Handover; own: boolean }[] = [];
  for (const trace of traces) {
    const hit = (payloadOf(trace).lines_returned || []).find((l: any) => Number(l.line_id) === Number(line.line_id));
    const good = Number(hit?.good_qty) || 0;
    const broken = Number(hit?.defective_qty) || 0;
    if (good + broken <= 0) continue;
    const given = hit.actual_return_at || hit.actual_return_date;
    found.push({
      own: Boolean(given),
      h: { at: String(given || traceTime(trace)), recordedAt: traceTime(trace), traceId: trace.trace_id, good, broken, by: personName(trace.User) },
    });
  }

  const storedDay = toYmd(line.actual_return_date);
  const outDay = toYmd(line.borrow_date);
  found.forEach(({ h, own }, i) => {
    if (own) return;
    const typedDay = dayOf(h.recordedAt);
    // The line stores the day of its last handover only. For an earlier one the typing moment is
    // the handover moment only when no other day is possible: typed the day the machines went out.
    const known = i === found.length - 1 && storedDay ? typedDay === storedDay : i === found.length - 1 || typedDay === outDay;
    if (known) return;
    h.at = i === found.length - 1 ? storedDay : "";
    h.enteredAt = h.recordedAt;
  });

  const list = found.map((f) => f.h);
  // Units the line says are back that no handover record explains (old bills).
  const good = (Number(line.good_returned_qty) || 0) - list.reduce((s, h) => s + h.good, 0);
  const broken = (Number(line.defective_returned_qty) || 0) - list.reduce((s, h) => s + h.broken, 0);
  if (good > 0 || broken > 0) {
    list.push({ at: list.length ? "" : storedDay, good: Math.max(0, good), broken: Math.max(0, broken), by: "" });
  }
  return list;
}

export interface Outstanding {
  qty: number;
  due: string;
  daysLate: number;
}

export function outstandingFor(inv: any, line: any, today: string = todayLocalStr()): Outstanding | null {
  const qty = Math.max(0, (Number(line.borrow_quantity) || 0) - (Number(line.good_returned_qty) || 0) - (Number(line.defective_returned_qty) || 0));
  if (qty <= 0) return null;
  const info = analyseLine(line, today, { issuedAt: inv?.issued_date || inv?.createdAt });
  return { qty, due: dueDateOf(line), daysLate: info.isOverdue ? info.daysLate : 0 };
}

// ── How the price was made ──────────────────────────────────────────────────

export interface PriceParts {
  base: number;
  minDays: number;
  rate: number;
  qty: number;
  /** Days of the first price beyond its period. */
  agreedExtra: number;
  rent: number;
  more: null | {
    /** "early": back before the return date, so these days came off. */
    kind: "late" | "extra" | "early";
    /** Days when every unit kept the same days, else machine-days. */
    units: number;
    days: boolean;
    perQty: number;
    amount: number;
  };
}

/** The parts of a line's amount, only when they add up to it exactly; else null. */
export function priceParts(inv: any, line: any): PriceParts | null {
  if (line.locked_base_price === undefined || line.locked_base_price === null) return null;
  const base = Number(line.locked_base_price) || 0;
  const minDays = Math.max(1, Number(line.locked_minimum_days) || 1);
  const rate = Number(line.locked_extra_daily_rate) || 0;
  const qty = Number(line.borrow_quantity) || 0;
  const out = toYmd(line.borrow_date);
  const expected = toYmd(line.expected_return_date);
  if (!out || !expected || qty <= 0) return null;

  const agreedDays = Math.max(1, daysBetween(out, expected));
  const rent = round(periodCharge({ base, minDays, rate, days: agreedDays, qty }));
  const amount = lineValueSoFar(line);
  const rest = round(amount - rent);
  const parts: PriceParts = { base, minDays, rate, qty, agreedExtra: Math.max(0, agreedDays - minDays), rent, more: null };
  if (Math.abs(rest) < 0.005) return parts;
  if (rate <= 0) return null;

  const units = Math.round(Math.abs(rest) / rate);
  if (units <= 0 || Math.abs(units * rate - Math.abs(rest)) >= 0.005) return null;
  const openEnded = isOpenEnded(line);
  const back = toYmd(line.actual_return_date);
  const early = rest < 0;
  if (early && (openEnded || !back)) return null;
  // With a due date, more money is only "late" if something shows the machine was late.
  if (!early && !openEnded && !(Number(line.accrued_days) > 0 || (back && back > expected))) return null;

  const returned = (Number(line.good_returned_qty) || 0) + (Number(line.defective_returned_qty) || 0);
  const together = qty === 1 || returned === 0 || (returned === qty && handoversFor(inv, line).length === 1);
  const asDays = together && units % qty === 0;
  parts.more = {
    kind: early ? "early" : openEnded ? "extra" : "late",
    units: asDays ? units / qty : units,
    days: asDays,
    perQty: asDays ? qty : 1,
    amount: rest,
  };
  return parts;
}

// ── Payments ────────────────────────────────────────────────────────────────

export interface PaymentRow {
  id: string;
  amount: number;
  refund: boolean;
  advance: boolean;
  method: string;
  at: string;
  enteredAt?: string;
  recordedAt: string;
  by: string;
  voided: boolean;
  voidedAt: string;
  paymentId: number | null;
  /** Cancelled by a person (only these can be brought back). */
  cancelledByPerson: boolean;
  /** From the history: why and by whom it was cancelled; who approved bringing it back. */
  reason: { en: string; si: string; note: string };
  cancelledBy: string;
  restoredAt: string;
  restoredBy: string;
}

/** The latest cancel / bring-back record of one payment. */
const paymentTrace = (inv: any, action: string, paymentId: unknown) =>
  tracesOf(inv)
    .filter((tr) => actionOf(tr) === action && Number(payloadOf(tr).payment_id) === Number(paymentId))
    .sort((a, b) => stampOf(traceTime(a)) - stampOf(traceTime(b)))
    .pop();

export function paymentRows(inv: any): PaymentRow[] {
  return paymentsOf(inv)
    .map((p: any, i: number) => {
      const amount = Number(p.payment_amount) || 0;
      const at = String(p.payment_date || p.createdAt || "");
      const recordedAt = String(p.entered_at || p.createdAt || at);
      const voided = Boolean(p.is_voided);
      const cancel = voided ? paymentTrace(inv, "PAYMENT_CANCELLED", p.payment_id) : undefined;
      const restore = voided ? undefined : paymentTrace(inv, "PAYMENT_RESTORED", p.payment_id);
      const why = payloadOf(cancel);
      return {
        id: String(p.payment_id ?? `p${i}`),
        amount,
        refund: amount < 0,
        advance: Boolean(p.is_advance),
        method: String(p.method || ""),
        at,
        enteredAt: at && recordedAt && dayOf(at) !== dayOf(recordedAt) ? recordedAt : undefined,
        recordedAt,
        by: personName(p.User) || p.staff_name || "",
        voided,
        voidedAt: String(p.voided_at || ""),
        paymentId: Number(p.payment_id) || null,
        cancelledByPerson: voided && Boolean(p.voided_by_user_id),
        reason: { en: String(why.reason_label_en || ""), si: String(why.reason_label_si || ""), note: String(why.reason_note || "") },
        cancelledBy: personName(cancel?.User),
        restoredAt: restore ? traceTime(restore) : "",
        restoredBy: String(payloadOf(restore).approved_by_name || ""),
      };
    })
    .sort((a, b) => stampOf(a.at) - stampOf(b.at));
}

/** Money received less money given back; cancelled payments do not count. */
export const paidTotal = (inv: any): number => round(paymentRows(inv).reduce((s, p) => (p.voided ? s : s + p.amount), 0));

// ── Document kept at the shop ───────────────────────────────────────────────

export interface DocumentFacts {
  takenAt: string;
  takenBy: string;
  returnedBy: string;
}

export function documentFacts(inv: any): DocumentFacts {
  const traces = [...tracesOf(inv)].sort((a, b) => stampOf(traceTime(a)) - stampOf(traceTime(b)));
  const kept = traces.filter((tr) => actionOf(tr) === "ID_RETAINED").pop();
  const returnedAt = inv?.document_returned_at;
  const by = ["ID_RELEASED", "INVOICE_COMPLETED", "RETURN_PROCESSED"]
    .map((action) => traces.find((tr) => actionOf(tr) === action && near(traceTime(tr), returnedAt)))
    .find(Boolean);
  return {
    takenAt: kept ? traceTime(kept) : String(inv?.issued_date || ""),
    takenBy: kept ? personName(kept.User) : personName(inv?.issued_by),
    returnedBy: personName(by?.User),
  };
}

// ── History ─────────────────────────────────────────────────────────────────

export type HistoryKind =
  | "payRestored" | "given" | "back" | "payment" | "cancelled" | "docBack" | "docKept" | "done" | "reopened" | "fees" | "method" | "printed" | "saleReturn" | "deleted" | "restored" | "other" | "activity";

export interface HistoryRow {
  key: string;
  kind: HistoryKind;
  at: string;
  /** Where it sits when its own day is unknown. */
  sortAt?: number;
  by: string;
  line?: any;
  handover?: Handover;
  payment?: PaymentRow;
  trace?: any;
  /** Activity events about this same happening (their checked state is shown on the row). */
  events: any[];
}

const TRACE_KINDS: Record<string, HistoryKind> = {
  INVOICE_COMPLETED: "done",
  INVOICE_REOPENED: "reopened",
  FEES_UPDATED: "fees",
  FEE_LINE_ADDED: "fees",
  PAYMENT_METHOD_CHANGED: "method",
  RECEIPT_PRINTED: "printed",
  SALE_RETURN: "saleReturn",
  INVOICE_DELETED: "deleted",
  INVOICE_RESTORED: "restored",
  ID_RELEASED: "docBack",
  ID_RETAINED: "docKept",
  PAYMENT_RESTORED: "payRestored",
};
/** Already told by the machines and payments themselves. */
const COVERED = ["INVOICE_CREATED", "CREATED", "RETURN_PROCESSED", "PAYMENT_RECEIVED", "REFUND_ISSUED", "PAYMENT_CANCELLED"];

const EVENT_KINDS: Record<string, HistoryKind> = {
  invoice_created: "given",
  backdated_bill: "given",
  return: "back",
  backdated_return: "back",
  payment: "payment",
  customer_payment: "payment",
  backdated_payment: "payment",
  refund: "payment",
  payment_voided: "cancelled",
  payment_restored: "payRestored",
  discount: "fees",
  invoice_reopened: "reopened",
};

const known = (v: unknown) => v !== undefined && v !== null && v !== "";
const sameMoney = (a: unknown, b: unknown) => Math.abs(Math.abs(Number(a)) - Math.abs(Number(b))) < 0.005;
const RECORDED_WITHIN = 60_000;

/** Could this row be what the activity event is about? Every fact the two share must agree. */
const fits = (row: HistoryRow, ev: any): boolean => {
  const at = ev.occurred_at;
  switch (row.kind) {
    case "given":
      return true;
    case "payment": {
      const p = row.payment!;
      return (
        p.refund === (ev.type === "refund") &&
        near(at, p.recordedAt, RECORDED_WITHIN) &&
        (!known(ev.amount) || sameMoney(ev.amount, p.amount)) &&
        (!known(ev.data?.method) || ev.data.method === p.method)
      );
    }
    case "cancelled":
      return near(at, row.at, RECORDED_WITHIN) && (!known(ev.amount) || sameMoney(ev.amount, row.payment!.amount));
    case "fees": {
      const next = ev.data?.new_amount;
      const line = ev.data?.fee_line;
      if (line || row.trace?.event_action === "FEE_LINE_ADDED") {
        const p = payloadOf(row.trace);
        return line === p.kind && near(at, row.at, RECORDED_WITHIN) && sameMoney(next, p.after);
      }
      return near(at, row.at, RECORDED_WITHIN) && (!known(next) || sameMoney(next, payloadOf(row.trace).discount_amount));
    }
    case "back": {
      const h = row.handover!;
      const day = ev.data?.actual_return_date;
      return near(at, h.recordedAt, RECORDED_WITHIN) && (!day || !h.at || dayOf(h.at) === toYmd(day));
    }
    default:
      return near(at, row.at, RECORDED_WITHIN);
  }
};

/** The one row an event is surely about, else undefined. */
const rowFor = (rows: HistoryRow[], ev: any): HistoryRow | undefined => {
  const kind = EVENT_KINDS[String(ev.type)];
  if (!kind) return undefined;
  const found = rows.filter((r) => r.kind === kind && fits(r, ev));
  if (kind !== "back") return found.length === 1 ? found[0] : undefined;
  // One handover can cover several lines: judge the whole handover, and it must be the only one.
  const handovers = new Map<number, HistoryRow[]>();
  found.forEach((r) => {
    const id = Number(r.handover!.traceId);
    if (id) handovers.set(id, [...(handovers.get(id) || []), r]);
  });
  const matching = [...handovers.values()].filter((group) => {
    const units = group.reduce((s, r) => s + r.handover!.good + r.handover!.broken, 0);
    const broken = group.reduce((s, r) => s + r.handover!.broken, 0);
    return (!known(ev.data?.returned_qty) || Number(ev.data.returned_qty) === units) && (!known(ev.data?.damaged_qty) || Number(ev.data.damaged_qty) === broken);
  });
  return matching.length === 1 ? matching[0][0] : undefined;
};

/** An event's sentence without the bill number, customer and person the window already shows. */
export const bareSentence = (sentence: string, ev: any): string => {
  const drop = [ev.customer_name, ev.data?.customer_name, ev.actor_name, ev.data?.staff_name].filter(Boolean);
  return sentence
    .split(" · ")
    .map((part) => part.replace(/\s*\bINV-\d+\b/g, "").trim())
    .filter((part) => part && !drop.includes(part))
    .join(" · ");
};

/** Everything that happened on the bill, oldest first, each happening once. */
export function historyRows(inv: any, activity: any[] = []): HistoryRow[] {
  const rows: HistoryRow[] = [];
  const push = (row: Omit<HistoryRow, "events">) => rows.push({ ...row, events: [] });
  const lines = linesOf(inv);

  push({ key: "given", kind: "given", at: lines[0] ? outAtOf(inv, lines[0]) : String(inv?.issued_date || inv?.createdAt || ""), by: personName(inv?.issued_by) });
  lines.forEach((line) => {
    // An undated handover goes where it was typed in, but never after the next one of its line.
    let next = Infinity;
    const list = handoversFor(inv, line);
    const sortAt = list.map(() => Infinity);
    for (let i = list.length - 1; i >= 0; i--) {
      next = stampOf(list[i].at) || Math.min(stampOf(list[i].recordedAt) || Infinity, next);
      sortAt[i] = next;
    }
    list.forEach((h, i) => push({ key: `back-${line.line_id}-${i}`, kind: "back", at: h.at, sortAt: sortAt[i], by: h.by, line, handover: h }));
  });
  paymentRows(inv).forEach((p) => {
    push({ key: `pay-${p.id}`, kind: "payment", at: p.at, by: p.by, payment: p });
    if (p.voided) push({ key: `void-${p.id}`, kind: "cancelled", at: p.voidedAt, by: "", payment: p });
  });

  tracesOf(inv).forEach((trace: any, i: number) => {
    const action = actionOf(trace);
    if (COVERED.includes(action)) return;
    push({ key: `trace-${trace.trace_id ?? i}`, kind: TRACE_KINDS[action] || "other", at: traceTime(trace), by: personName(trace.User), trace });
  });

  // A document handed back without its own record (at completion or at a handover).
  const returnedAt = inv?.document_returned_at;
  if (returnedAt && !inv?.id_card_status && !rows.some((r) => r.kind === "docBack" && near(r.at, returnedAt))) {
    push({ key: "doc-back", kind: "docBack", at: String(returnedAt), by: documentFacts(inv).returnedBy });
  }

  activity.forEach((ev) => {
    const row = rowFor(rows, ev);
    if (row) row.events.push(ev);
    else rows.push({ key: `activity-${ev.event_id}`, kind: "activity", at: String(ev.occurred_at || ""), by: String(ev.actor_name || ev.data?.staff_name || ""), events: [ev] });
  });

  // Undated rows go last rather than pretending to be first.
  const place = (r: HistoryRow) => r.sortAt ?? (stampOf(r.at) || Infinity);
  return rows.sort((a, b) => place(a) - place(b) || 0);
}
