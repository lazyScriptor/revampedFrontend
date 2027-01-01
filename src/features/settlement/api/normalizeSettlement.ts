/**
 * Every settlement reply goes through here once, in the API layer.
 *
 * The first version of the screens read field names that the server never sends
 * (`out_qty`, `before.total`, `payment_allocated`, …), so real replies showed
 * "× undefined", an always-full bar and NaN amounts. The pages now only read the
 * shapes in `../types`, built from what `customerSettlementService.js` really sends
 * (see `__tests__/__fixtures__/settlementServerReplies.json`).
 */
import type {
  AgeBucket,
  BillChange,
  BillFigures,
  BillLine,
  LeftoverMode,
  OpenBill,
  OpenBillMachine,
  OpenBillsPage,
  OverviewBill,
  OverviewMachine,
  PreviewBill,
  SavedSettlement,
  SettlementOverview,
  SettlementPreview,
  SplitRule,
} from "../types";

type Raw = Record<string, any> | null | undefined;

/** Finite number or 0. Never lets NaN, null or "12.00" strings through. */
export const num = (v: unknown): number => {
  const n = typeof v === "string" ? Number(v.replace(/,/g, "")) : Number(v);
  return Number.isFinite(n) ? n : 0;
};
const int = (v: unknown) => Math.round(num(v));
const cents = (v: unknown) => Math.round(num(v) * 100);
const money = (v: unknown) => cents(v) / 100;
const str = (v: unknown): string | null => (v === null || v === undefined || v === "" ? null : String(v));
const ymd = (v: unknown): string | null => {
  const s = str(v);
  return s ? s.slice(0, 10) : null;
};
const arr = <T = any>(v: unknown): T[] => {
  if (Array.isArray(v)) return v as T[];
  if (typeof v === "string") {
    try {
      const parsed = JSON.parse(v);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};
const obj = (v: unknown): Record<string, any> => {
  if (v && typeof v === "object" && !Array.isArray(v)) return v as Record<string, any>;
  if (typeof v === "string") {
    try {
      const parsed = JSON.parse(v);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
};
/** The ID card mark: 1 / "1" / "RETAINED" all mean the shop holds the card. */
export const idCardHeld = (v: unknown) => v === 1 || v === "1" || v === true || String(v).toUpperCase() === "RETAINED";
const bucket = (v: unknown, days: number): AgeBucket =>
  v === "green" || v === "amber" || v === "red" ? v : days < 7 ? "green" : days <= 30 ? "amber" : "red";

/** api.ts already unwraps axios' `response.data`; the server wraps its payload in `{ status, data }`. */
export const unwrapBody = (res: unknown): Raw => {
  const r = obj(res);
  return r && "data" in r && r.data && typeof r.data === "object" && ("status" in r || Object.keys(r).length === 1)
    ? r.data
    : r;
};

const customerName = (c: Raw) => {
  if (!c) return "";
  if (c.name) return String(c.name);
  if (c.customer_type === "Business" && c.company_name) return String(c.company_name);
  return `${c.first_name || ""} ${c.last_name || ""}`.trim() || String(c.company_name || `#${c.customer_id ?? ""}`);
};

// ─── Overview ─────────────────────────────────────────────────────────────────

export function normalizeOverview(raw: Raw): SettlementOverview {
  const r = obj(raw);
  const c = obj(r.customer);
  const s = obj(r.summary);
  const lp = r.summary?.last_payment ? obj(s.last_payment) : null;
  return {
    customer: {
      customer_id: int(c.customer_id),
      name: customerName(c),
      phone_number: str(c.phone_number),
      nic_number: str(c.nic_number),
      customer_type: str(c.customer_type),
      deposit_balance: money(c.deposit_balance),
      is_id_retained_currently: Boolean(c.is_id_retained_currently),
    },
    summary: {
      total_owed: money(s.total_owed),
      open_bills_count: int(s.open_bills_count),
      machines_out_count: int(s.machines_out_count),
      oldest_unpaid_bill_date: str(s.oldest_unpaid_bill_date),
      id_cards_held_count: int(s.id_cards_held_count),
      last_payment: lp
        ? {
            amount: money(lp.payment_amount ?? lp.amount),
            date: str(lp.payment_date ?? lp.date),
            method: str(lp.method),
          }
        : null,
    },
    bills_bar: arr(r.bills_bar).map(
      (b): OverviewBill => ({
        invoice_id: int(b.invoice_id),
        issued_date: str(b.issued_date),
        status: String(b.status || ""),
        id_card_held: idCardHeld(b.id_card_status),
        live_total: money(b.live_total),
        amount_paid: money(b.amount_paid),
        owed: Math.max(0, money(b.owed)),
        age_days: int(b.age_days),
        age_bucket: bucket(b.age_bucket, int(b.age_days)),
      }),
    ),
    machines_bar: arr(r.machines_bar).map(
      (m): OverviewMachine => ({
        equipment_id: int(m.equipment_id),
        equipment_name: String(m.equipment_name || `#${m.equipment_id}`),
        equipment_name_si: str(m.equipment_name_si),
        serial_number: str(m.serial_number),
        is_bulk_item: Boolean(m.is_bulk_item),
        image_url: str(m.image_url),
        category_name: str(m.category_name),
        units_out: int(m.units_out),
        bills_count: int(m.bills_count),
        invoice_ids: arr(m.invoice_ids).map(int),
        oldest_due_date: ymd(m.oldest_due_date),
      }),
    ),
  };
}

// ─── Open bills ───────────────────────────────────────────────────────────────

export function normalizeOpenBills(raw: Raw): OpenBillsPage {
  const r = obj(raw);
  return {
    bills: arr(r.bills).map(
      (b): OpenBill => ({
        invoice_id: int(b.invoice_id),
        issued_date: str(b.issued_date),
        status: String(b.status || ""),
        age_days: int(b.age_days),
        age_bucket: bucket(b.age_bucket, int(b.age_days)),
        live_total: money(b.live_total),
        billed_total_amount: money(b.billed_total_amount),
        accrued_charges: money(b.accrued_charges),
        discount_amount: money(b.discount_amount),
        amount_paid: money(b.amount_paid),
        balance: Math.max(0, money(b.balance)),
        growing_per_day: money(b.growing_per_day),
        machines_out_count: int(b.machines_out_count),
        machine_counts: arr(b.machine_counts).map(
          (m): OpenBillMachine => ({
            equipment_id: int(m.equipment_id),
            equipment_name: String(m.equipment_name || `#${m.equipment_id}`),
            equipment_name_si: str(m.equipment_name_si),
            serial_number: str(m.serial_number),
            is_bulk_item: Boolean(m.is_bulk_item),
            image_url: str(m.image_url),
            expected_return_date: ymd(m.expected_return_date),
            borrow_quantity: int(m.borrow_quantity),
            returned_qty: int(m.returned_qty),
            units_out: int(m.units_out),
            fully_back: m.fully_back === undefined ? int(m.units_out) === 0 : Boolean(m.fully_back),
          }),
        ),
        id_card_held: idCardHeld(b.id_card_status),
        on_behalf_of_customer_id: b.on_behalf_of_customer_id ? int(b.on_behalf_of_customer_id) : null,
      }),
    ),
    total: int(r.total),
    page: Math.max(1, int(r.page)),
    limit: Math.max(1, int(r.limit) || 30),
    total_pages: Math.max(1, int(r.total_pages)),
  };
}

// ─── Preview / saved settlement ───────────────────────────────────────────────

const figures = (f: Raw): BillFigures => {
  const x = obj(f);
  return {
    total: money(x.total_amount),
    billed_total: money(x.billed_total_amount),
    accrued: money(x.accrued_charges),
    paid: money(x.amount_paid),
    discount: money(x.discount_amount),
    balance: Math.max(0, money(x.balance)),
    give_back: Math.max(0, money(x.give_back)),
    machines_out: int(x.machines_out_count),
  };
};

const lineOf = (l: Raw): BillLine => {
  const x = obj(l);
  return {
    line_id: int(x.line_id),
    equipment_id: int(x.equipment_id),
    equipment_name: String(x.equipment_name || `#${x.equipment_id}`),
    equipment_name_si: str(x.equipment_name_si),
    serial_number: str(x.serial_number),
    is_bulk_item: Boolean(x.is_bulk_item),
    image_url: str(x.image_url),
    borrow_quantity: int(x.borrow_quantity),
    expected_return_date: ymd(x.expected_return_date),
    returned_before: int(x.returned_before),
    out_before: int(x.out_before),
    returned_qty: int(x.returned_qty),
    damaged_qty: int(x.damaged_qty),
    out_after: int(x.out_after),
    late_fee: money(x.late_fee),
    extra_days_fee: money(x.extra_days_fee),
    extra_daily_rate: money(x.extra_daily_rate),
  };
};

/**
 * Older replies (saved before the server sent `lines`) only have `changes.lines` with the
 * returned lines under other names, and `machines_out_by_type`. Build what we can from those.
 */
const legacyLines = (b: Record<string, any>): BillLine[] => {
  const ch = obj(b.changes);
  const back = arr(ch.lines);
  const byType = arr(obj(b.before).machines_out_by_type);
  const names = new Map(byType.map((m: any) => [int(m.equipment_id), m]));
  const fromReturns = back.map((l: any): BillLine => {
    const meta: any = names.get(int(l.equipment_id)) || {};
    return {
      line_id: int(l.line_id),
      equipment_id: int(l.equipment_id),
      equipment_name: String(meta.equipment_name || `#${l.equipment_id}`),
      equipment_name_si: str(meta.equipment_name_si),
      serial_number: str(meta.serial_number),
      is_bulk_item: false,
      image_url: null,
      borrow_quantity: int(l.remaining_before),
      expected_return_date: null,
      returned_before: 0,
      out_before: int(l.remaining_before),
      returned_qty: int(l.returned_qty ?? num(l.good_qty) + num(l.defective_qty)),
      damaged_qty: int(l.defective_qty),
      out_after: int(l.remaining_after),
      late_fee: money(l.line_late_fee),
      extra_days_fee: money(l.line_rental_days_fee),
      extra_daily_rate: 0,
    };
  });
  const returnedEq = new Set(fromReturns.map((l) => l.equipment_id));
  const rest = byType
    .filter((m: any) => !returnedEq.has(int(m.equipment_id)) && int(m.units_out) > 0)
    .map(
      (m: any): BillLine => ({
        line_id: -int(m.equipment_id),
        equipment_id: int(m.equipment_id),
        equipment_name: String(m.equipment_name || `#${m.equipment_id}`),
        equipment_name_si: str(m.equipment_name_si),
        serial_number: str(m.serial_number),
        is_bulk_item: false,
        image_url: null,
        borrow_quantity: int(m.units_out),
        expected_return_date: null,
        returned_before: 0,
        out_before: int(m.units_out),
        returned_qty: 0,
        damaged_qty: 0,
        out_after: int(m.units_out),
        late_fee: 0,
        extra_days_fee: 0,
        extra_daily_rate: 0,
      }),
    );
  return [...fromReturns, ...rest];
};

/** The labelled list of what changed on a bill, in the order a cashier reads it. */
export function billChanges(b: Omit<PreviewBill, "changes">): BillChange[] {
  const out: BillChange[] = [];
  if (b.returned_qty > 0) out.push({ kind: "return", amount: 0, qty: b.returned_qty });
  if (b.damaged_qty > 0) out.push({ kind: "damaged", amount: 0, qty: b.damaged_qty });
  if (b.late_fee_added > 0) out.push({ kind: "late_fee", amount: b.late_fee_added });
  if (b.rental_days_added > 0) out.push({ kind: "extra_days", amount: b.rental_days_added });
  if (b.early_credit > 0) out.push({ kind: "early", amount: b.early_credit });
  if (b.discount_added > 0)
    out.push({
      kind: "discount",
      amount: b.discount_added,
      reason_en: b.discount_reason_en,
      reason_si: b.discount_reason_si,
    });
  for (const a of b.allocations) {
    out.push({ kind: a.is_wallet ? "wallet" : "payment", amount: a.amount, method: a.method });
  }
  return out;
}

const billOf = (raw: Raw): PreviewBill => {
  const b = obj(raw);
  const ch = obj(b.changes);
  const stamps = obj(b.stamps);
  const reason = ch.discount_reason ? obj(ch.discount_reason) : null;
  const before = figures(b.before);
  const after = figures(b.after);
  const paymentApplied = money(ch.payment_applied);
  const lines = Array.isArray(b.lines) ? b.lines.map(lineOf) : legacyLines(b);
  const base: Omit<PreviewBill, "changes"> = {
    invoice_id: int(b.invoice_id),
    issued_date: str(b.issued_date),
    queue_position: int(b.queue_position),
    changed: Boolean(b.changed),
    status_before: String(b.status_before || ""),
    status_after: String(b.status_after || ""),
    id_card_held: idCardHeld(b.id_card_status),
    before,
    after,
    payment_applied: paymentApplied,
    late_fee_added: money(ch.late_fee_added),
    rental_days_added: money(ch.rental_days_added),
    early_credit: money(ch.early_credit),
    discount_added: money(ch.discount_added),
    discount_reason_en: reason ? str(reason.label_en ?? reason.key) : null,
    discount_reason_si: reason ? str(reason.label_si ?? reason.label_en ?? reason.key) : null,
    returned_qty: int(ch.returned_qty),
    damaged_qty: int(ch.damaged_qty),
    owed_now: (cents(after.balance) + cents(paymentApplied)) / 100,
    allocations: arr(ch.payment_allocations).map((a: any) => ({
      amount: money(a.amount),
      method: String(a.method || ""),
      is_wallet: Boolean(a.is_wallet),
      payment_ymd: ymd(a.payment_ymd ?? a.payment_date),
    })),
    lines,
    paid_off: Boolean(stamps.paid_off),
    ready_to_close: Boolean(stamps.ready_to_close),
  };
  return { ...base, changes: billChanges(base) };
};

const leftoverMode = (v: unknown): LeftoverMode => (v === "change" || v === "none" ? v : "credit");
const splitRule = (v: unknown): SplitRule => (v === "cheaper_for_customer" ? v : "oldest_first");

export function normalizePreview(raw: Raw): SettlementPreview {
  const r = obj(raw);
  const t = obj(r.totals);
  const ca = obj(r.cheaper_alternative);
  const bills = arr(r.bills)
    .map(billOf)
    .sort((a, b) => a.queue_position - b.queue_position || a.invoice_id - b.invoice_id);
  return {
    customer_id: int(r.customer_id),
    customer_name: String(r.customer_name || ""),
    return_date: ymd(r.return_date),
    split_rule: splitRule(r.split_rule),
    cheaper: { available: Boolean(ca.available), saving: money(ca.saving), total_late_fees: money(ca.total_late_fees) },
    totals: {
      owed_before: money(t.owed_before),
      owed_after: money(t.owed_after),
      owed_now: bills.reduce((s, b) => s + cents(b.owed_now), 0) / 100,
      machines_out_before: int(t.machines_out_before),
      machines_out_after: int(t.machines_out_after),
      returned_qty: int(t.returned_qty),
      damaged_qty: int(t.damaged_qty),
      payment_total: money(t.payment_total),
      wallet_used: money(t.wallet_used),
      leftover_amount: money(t.leftover_amount),
      leftover_mode: leftoverMode(t.leftover_mode),
      late_fees_added: money(t.total_late_fees ?? t.late_fees_added),
      extra_days_added: money(t.total_extra_days ?? t.extra_days_added),
      give_back: money(t.give_back),
      discount_total: money(t.total_discount ?? t.discount_total),
      affected_bills_count: int(t.affected_bills_count),
    },
    bills,
    summary: { en: String(obj(r.summary).en || ""), si: String(obj(r.summary).si || "") },
    preview_version: String(r.preview_version || ""),
  };
}

export function normalizeSaved(raw: Raw): SavedSettlement {
  const r = obj(raw);
  return {
    ...normalizePreview(r),
    settlement_id: int(r.settlement_id),
    settled_at: str(r.settled_at),
    staff_name: str(r.staff_name),
    is_voided: Boolean(r.is_voided),
  };
}

/** The 409 `settlement_changed` reply carries a fresh preview; find it wherever the error put it. */
export function conflictPreviewOf(err: any): SettlementPreview | null {
  if (!err || err.status !== 409) return null;
  const candidates = [err?.data?.data?.preview, err?.data?.preview, err?.preview];
  const found = candidates.find((p) => p && typeof p === "object");
  if (!found && err.code !== "settlement_changed") return null;
  return found ? normalizePreview(found) : null;
}
