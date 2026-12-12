import { formatLocalDate, todayLocalStr } from "@/lib/dates";

/**
 * "Where does this rental line stand today?" — one place for cost-today and overdue.
 *
 * Billing rules (mirrors backend `processReturn`):
 *  • The line's price is locked at dispatch (`line_total_amount`).
 *  • Late fees exist ONLY when the line's return date is tracked (`track_overdue`) and the machine
 *    comes back AFTER `expected_return_date`: fee = chargeable late days × extra daily rate × units
 *    returned, where days still inside the paid minimum period are not charged (`chargeableLateDays`).
 *  • A line dispatched with NO return date is "open-ended": it was priced for 1 day, but it is billed
 *    for the days it is really out. Every day beyond what the locked price covers adds the extra daily
 *    rate per unit. That is rental ("extra days", `extraDaysFee`), not a late fee and not "overdue", so
 *    it never raises the overdue alarm. The money is the same; only the label differs.
 */

const DAY = 86_400_000;

/** "2026-10-25" or "2026-10-25T00:00:00Z" → "2026-10-25" (date-only, timezone-safe). */
export const toYmd = (value: unknown): string => {
  if (!value) return "";
  const s = String(value);
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (m) return m[1];
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? "" : formatLocalDate(d);
};

/** Whole days from `from` to `to` (both YYYY-MM-DD). Negative if `to` is earlier. */
export const daysBetween = (from: string, to: string): number => {
  const parse = (v: string) => {
    const [y, m, d] = v.split("-").map(Number);
    return Date.UTC(y, (m || 1) - 1, d || 1);
  };
  if (!from || !to) return 0;
  return Math.round((parse(to) - parse(from)) / DAY);
};

const isTracked = (v: unknown) => !(v === false || v === 0 || v === "0");

/**
 * A line has a due date only when return tracking is on (`track_overdue`). A line saved without one
 * keeps `expected_return_date = borrow_date` only because the column is required: that stored date is
 * never a due date. Mirrors backend `hasDueDate` / `dueDateOf` in utils/rentalDays.js.
 */
export const hasDueDate = (line: { track_overdue?: unknown } | null | undefined): boolean => isTracked(line?.track_overdue);
/** The due date to show or compare (yyyy-mm-dd), or "" when the line has none. */
export const dueDateOf = (line: { track_overdue?: unknown; expected_return_date?: unknown } | null | undefined): string =>
  hasDueDate(line) ? toYmd(line?.expected_return_date) : "";

/** Dispatched without a return date: untracked and due on the out date (a waived line keeps its real due date). */
export const isOpenEnded = (line: { track_overdue?: unknown; borrow_date?: unknown; expected_return_date?: unknown }): boolean => {
  const out = toYmd(line.borrow_date);
  return !isTracked(line.track_overdue) && !!out && out === toYmd(line.expected_return_date);
};

/**
 * The moment a line went out: the bill's time of day, on the line's out date.
 * Null when the bill's time is unknown (then day counts fall back to calendar dates).
 */
export const lineOutAt = (line: { borrow_date?: unknown }, issuedAt?: string | Date | null): Date | null => {
  if (!issuedAt) return null;
  const issued = issuedAt instanceof Date ? issuedAt : new Date(issuedAt);
  if (Number.isNaN(issued.getTime())) return null;
  const day = toYmd(line.borrow_date);
  if (!day || formatLocalDate(issued) === day) return issued;
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d, issued.getHours(), issued.getMinutes(), issued.getSeconds());
};

/** Longest return grace a shop can set (minutes). Mirrors backend `MAX_DAY_GRACE_MINUTES`. */
export const MAX_DAY_GRACE_MINUTES = 720;
/** A line's locked return grace in minutes (0 when the line predates the setting). Mirrors backend `graceMinutesOf`. */
export const graceMinutesOf = (line: { locked_day_grace_minutes?: unknown } | null | undefined): number => {
  const n = Math.floor(Number(line?.locked_day_grace_minutes));
  return Number.isFinite(n) && n > 0 ? Math.min(n, MAX_DAY_GRACE_MINUTES) : 0;
};

/**
 * Rental days are elapsed time rounded up: past 24 hours plus the line's return grace is the next day,
 * minimum 1. No grace: 29 hours = 2 days. With 2 hours' grace: 25.5 h = 1 day, 26.5 h = 2 days, and
 * 10 days + 1 h = 10 days. Mirrors backend `elapsedRentalDays`.
 */
export const elapsedDays = (outAt: Date, to: Date, graceMinutes = 0): number => {
  const ms = to.getTime() - outAt.getTime();
  if (!Number.isFinite(ms)) return 1;
  return Math.max(1, Math.ceil((ms - Math.max(0, Number(graceMinutes) || 0) * 60_000) / DAY));
};

/** Days out for billing: out date to `to`, never less than 1 (a same-day return is a day). */
export const billableDaysOut = (outDate: string, to: string): number => Math.max(1, daysBetween(outDate, to));

// ── The pricing rule (mirrors backend utils/rentalDays.js `periodCharge` / `chargeableLateDays`) ──
// The base price pays for the whole minimum period (e.g. Rs. 250 for up to 5 days). Every day after
// that period costs the extra daily rate. Both are per unit. A 1-day machine is the same rule with a
// 1-day period.

/** Charge for `days` out: (base + days past the period × extra rate) × qty. */
export const periodCharge = (p: { base: number; minDays: number; rate: number; days: number; qty: number }): number => {
  const days = Math.max(1, Number(p.days) || 1);
  const extra = Math.max(0, days - Math.max(1, Number(p.minDays) || 1));
  return ((Number(p.base) || 0) + extra * (Number(p.rate) || 0)) * (Number(p.qty) || 0);
};

/**
 * Chargeable late days for a line with a due date: days past the due date, but never days still
 * inside the paid minimum period (a 5-day item due back tomorrow and returned on day 3 owes nothing
 * extra). For 1-day machines this is plain days late.
 */
export const chargeableLateDays = (outDate: string, dueDate: string, to: string, minimumDays: number): number => {
  if (!dueDate || !to) return 0;
  const late = Math.max(0, daysBetween(dueDate, to));
  const contract = outDate ? Math.max(1, daysBetween(outDate, dueDate)) : 1;
  const insidePeriod = Math.max(0, Math.max(1, minimumDays || 1) - contract);
  return Math.max(0, late - insidePeriod);
};

/** Days charged beyond what the locked price already covers, for an open-ended line. */
export const openEndedExtraDays = (outDate: string, to: string, minimumDays: number): number =>
  Math.max(0, billableDaysOut(outDate, to) - Math.max(1, minimumDays || 1));

/** Optional exact moments, so days are counted by elapsed time instead of calendar dates. */
export interface LineClock {
  /** When the bill was written (the time machines went out). */
  issuedAt?: string | Date | null;
  /** The current moment for lines still out (defaults to now). */
  now?: Date;
  /** When the line's last handover happened, with its time. */
  backAt?: string | null;
}

export interface LineToday {
  isActive: boolean;
  tracked: boolean;
  qty: number;
  returned: number;
  pending: number;
  outDate: string;
  dueDate: string;
  isOverdue: boolean;
  /** Days past the due date (drives the "late" reminder). */
  daysLate: number;
  /** Late days actually charged: days past the due date that are also past the paid period. */
  chargedLateDays: number;
  /** Open-ended line: days it has been out so far (active) or was out (returned). */
  openEnded: boolean;
  /** Days charged beyond the locked price (open-ended lines only). */
  extraDays: number;
  /** Whole days the machine has been out / was out, at least 1. */
  daysOut: number;
  /** Days actually billed: the days the locked price covers plus any extra / late days. */
  billedDays: number;
  lockedCost: number;
  /** Late fee past a set due date (lines with a due date only). */
  lateFee: number;
  /** Rental for the extra days an open-ended line has been out (not a late fee). */
  extraDaysFee: number;
  costToday: number;
}

export function analyseLine(line: any, today: string = todayLocalStr(), clock: LineClock = {}): LineToday {
  const isActive = (line.line_status ?? line.status) === "Active";
  const qty = Number(line.borrow_quantity) || 0;
  const returned = (Number(line.good_returned_qty) || 0) + (Number(line.defective_returned_qty) || 0);
  const pending = Math.max(0, qty - returned);
  const tracked = isTracked(line.track_overdue);
  const dueDate = tracked ? toYmd(line.expected_return_date) : "";
  const daysLate = isActive && tracked && dueDate ? Math.max(0, daysBetween(dueDate, today)) : 0;
  const lockedCost = Number(line.line_total_amount) || 0;
  const outDate = toYmd(line.borrow_date);
  const openEnded = isOpenEnded(line);
  const minDays = Number(line.locked_minimum_days) || 1;
  const rate = Number(line.locked_extra_daily_rate) || 0;
  const outAt = lineOutAt(line, clock.issuedAt);
  const backYmd = toYmd(line.actual_return_date);
  const backMoment = !isActive && clock.backAt && /T|\d:\d/.test(clock.backAt) ? new Date(clock.backAt) : null;
  const endMoment = isActive ? clock.now ?? new Date() : backMoment;
  // Elapsed time when both moments are known, calendar dates otherwise.
  const timed = openEnded && !!outAt && !!endMoment && !Number.isNaN(endMoment.getTime());
  const elapsedOut = timed ? elapsedDays(outAt as Date, endMoment as Date, graceMinutesOf(line)) : 0;
  // The server keeps the running charge on the line (`accrued_charge`); use it so the ledger always
  // matches the invoice total and every report. Work it out here only when it is not sent.
  const server = isActive && line.accrued_charge !== undefined && line.accrued_charge !== null;
  const extraDays = openEnded && isActive
    ? server ? Number(line.accrued_days) || 0 : timed ? Math.max(0, elapsedOut - Math.max(1, minDays)) : openEndedExtraDays(outDate, today, minDays)
    : 0;
  // Days past the due date (the reminder) vs. days actually charged (never inside the paid period).
  const chargedLate = server && !openEnded ? Number(line.accrued_days) || 0 : isActive && tracked ? chargeableLateDays(outDate, dueDate, today, minDays) : 0;
  // What is owed so far beyond the locked price: a late fee (due date set) or extra rental days (none).
  const runningFee = server ? Number(line.accrued_charge) || 0 : (openEnded ? extraDays : chargedLate) * rate * pending;
  const lateFee = openEnded ? 0 : runningFee;
  const extraDaysFee = openEnded ? runningFee : 0;

  const endDay = !isActive && backYmd ? backYmd : today;
  const daysOut = server && Number(line.days_out) > 0 ? Number(line.days_out) : timed ? elapsedOut : outDate ? billableDaysOut(outDate, endDay) : 1;
  const contractDays = toYmd(line.expected_return_date) && outDate ? Math.max(1, daysBetween(outDate, toYmd(line.expected_return_date))) : 1;
  // Settled lines: read the billed days back from the amount actually charged, so a line that was
  // closed before extra days were billed shows "billed 1" next to "2 days out" instead of looking right.
  const basePrice = Number(line.locked_base_price) || 0;
  const perUnit = qty > 0 ? lockedCost / qty : 0;
  const paidDays = rate > 0 && perUnit > basePrice ? minDays + Math.round((perUnit - basePrice) / rate) : Math.max(1, minDays);
  const billedDays = !isActive ? paidDays : openEnded ? daysOut : tracked ? Math.max(contractDays, daysOut) : contractDays;

  return {
    isActive,
    tracked,
    qty,
    returned,
    pending,
    outDate,
    dueDate,
    isOverdue: !openEnded && (daysLate > 0 || chargedLate > 0),
    daysLate: Math.max(daysLate, chargedLate),
    chargedLateDays: chargedLate,
    openEnded,
    extraDays,
    daysOut,
    billedDays,
    lockedCost,
    lateFee,
    extraDaysFee,
    costToday: lockedCost + (isActive ? runningFee : 0),
  };
}

export interface InvoiceToday {
  lines: LineToday[];
  costToday: number;
  lateFeeToday: number;
  extraDaysToday: number;
  outCount: number;
  returnedCount: number;
  overdueCount: number;
  earliestOut: string;
}

export function summariseInvoice(
  rawLines: any[],
  today: string = todayLocalStr(),
  clock: Omit<LineClock, "backAt"> & { backAtFor?: (line: any) => string | null } = {},
): InvoiceToday {
  const lines = rawLines.map((l) => analyseLine(l, today, { issuedAt: clock.issuedAt, now: clock.now, backAt: clock.backAtFor?.(l) ?? null }));
  const outDates = lines.map((l) => l.outDate).filter(Boolean).sort();
  return {
    lines,
    costToday: lines.reduce((s, l) => s + l.costToday, 0),
    lateFeeToday: lines.reduce((s, l) => s + (l.isActive ? l.lateFee : 0), 0),
    extraDaysToday: lines.reduce((s, l) => s + (l.isActive ? l.extraDaysFee : 0), 0),
    outCount: lines.filter((l) => l.isActive).length,
    returnedCount: lines.filter((l) => !l.isActive).length,
    overdueCount: lines.filter((l) => l.isOverdue).length,
    earliestOut: outDates[0] || "",
  };
}
