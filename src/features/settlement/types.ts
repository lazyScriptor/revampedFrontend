import type { ReasonValue } from "@/features/activity/types";

// ─── Request side (what the server reads) ─────────────────────────────────────

export type OpenBillsFilter = "payment_due" | "machines_out" | "all_back" | "completed" | "all";
export type OpenBillsDatePreset = "this_month" | "last_3_months" | "this_year" | "custom" | "all";
export type OpenBillsSort = "oldest" | "biggest_balance" | "newest";
export type SplitRule = "oldest_first" | "cheaper_for_customer";
/** How money flows when nobody fixed the order by hand. "returned_first" is the server's own order. */
export type QueueRule = "returned_first" | "biggest_first" | "split_evenly";
export type LeftoverMode = "credit" | "change" | "none";
export type AgeBucket = "green" | "amber" | "red";

export interface OpenBillsQueryParams {
  filter?: OpenBillsFilter;
  date_preset?: OpenBillsDatePreset;
  from?: string;
  to?: string;
  equipment_id?: number;
  category_id?: number;
  sort?: OpenBillsSort;
  page?: number;
  limit?: number;
}

export interface SettlementReturnPlacementInput {
  invoice_line_id: number;
  qty: number;
  damaged_qty: number;
}

export interface SettlementReturnInput {
  equipment_id: number;
  qty: number;
  damaged_qty: number;
  placement?: SettlementReturnPlacementInput[];
}

export interface SettlementPaymentInput {
  amount: number;
  method: string;
  payment_date?: string;
  date_reason?: ReasonValue;
}

export interface SettlementDiscountInput {
  invoice_id: number;
  amount?: number;
  pct?: number;
  reason: ReasonValue;
}

export interface SettlementPreviewRequest {
  invoice_ids?: number[];
  returns?: SettlementReturnInput[];
  return_date?: string;
  date_reason?: ReasonValue;
  split_rule?: SplitRule;
  payments?: SettlementPaymentInput[];
  queue_order?: number[];
  bill_amounts?: Record<number, number>;
  discounts?: SettlementDiscountInput[];
  leftover_mode?: LeftoverMode;
  use_wallet_amount?: number;
  note?: string;
}

// ─── Reply side, after `normalizeSettlement.ts` (the pages only read these) ──

export interface SettlementCustomer {
  customer_id: number;
  name: string;
  phone_number: string | null;
  nic_number: string | null;
  customer_type: string | null;
  deposit_balance: number;
  is_id_retained_currently: boolean;
}

export interface SettlementOverviewSummary {
  total_owed: number;
  open_bills_count: number;
  machines_out_count: number;
  oldest_unpaid_bill_date: string | null;
  id_cards_held_count: number;
  last_payment: { amount: number; date: string | null; method: string | null } | null;
}

export interface OverviewBill {
  invoice_id: number;
  issued_date: string | null;
  status: string;
  id_card_held: boolean;
  live_total: number;
  amount_paid: number;
  owed: number;
  age_days: number;
  age_bucket: AgeBucket;
}

export interface OverviewMachine {
  equipment_id: number;
  equipment_name: string;
  equipment_name_si: string | null;
  serial_number: string | null;
  is_bulk_item: boolean;
  image_url: string | null;
  category_name: string | null;
  units_out: number;
  bills_count: number;
  invoice_ids: number[];
  oldest_due_date: string | null;
}

export interface SettlementOverview {
  customer: SettlementCustomer;
  summary: SettlementOverviewSummary;
  bills_bar: OverviewBill[];
  machines_bar: OverviewMachine[];
}

export interface OpenBillMachine {
  equipment_id: number;
  equipment_name: string;
  equipment_name_si: string | null;
  serial_number: string | null;
  is_bulk_item: boolean;
  image_url: string | null;
  expected_return_date: string | null;
  borrow_quantity: number;
  returned_qty: number;
  units_out: number;
  fully_back: boolean;
}

export interface OpenBill {
  invoice_id: number;
  issued_date: string | null;
  status: string;
  age_days: number;
  age_bucket: AgeBucket;
  live_total: number;
  billed_total_amount: number;
  accrued_charges: number;
  discount_amount: number;
  amount_paid: number;
  balance: number;
  growing_per_day: number;
  machines_out_count: number;
  machine_counts: OpenBillMachine[];
  id_card_held: boolean;
  on_behalf_of_customer_id: number | null;
}

export interface OpenBillsPage {
  bills: OpenBill[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

/** One rental line of a bill and what happens to it in this settlement. */
export interface BillLine {
  line_id: number;
  equipment_id: number;
  equipment_name: string;
  equipment_name_si: string | null;
  serial_number: string | null;
  is_bulk_item: boolean;
  image_url: string | null;
  borrow_quantity: number;
  expected_return_date: string | null;
  returned_before: number;
  out_before: number;
  returned_qty: number;
  damaged_qty: number;
  out_after: number;
  late_fee: number;
  /** Rental for extra days on a line with no due date (not a late fee). */
  extra_days_fee: number;
  /** Price of one extra day for one unit (locked at dispatch). */
  extra_daily_rate: number;
}

export interface BillFigures {
  /** Bill total incl. running charges (live total). */
  total: number;
  billed_total: number;
  accrued: number;
  paid: number;
  discount: number;
  balance: number;
  /** Paid more than the bill costs. */
  give_back: number;
  machines_out: number;
}

export interface BillAllocation {
  amount: number;
  method: string;
  is_wallet: boolean;
  payment_ymd: string | null;
}

export type BillChangeKind = "return" | "damaged" | "late_fee" | "extra_days" | "early" | "discount" | "payment" | "wallet";

export interface BillChange {
  kind: BillChangeKind;
  amount: number;
  qty?: number;
  method?: string;
  reason_en?: string | null;
  reason_si?: string | null;
}

export interface PreviewBill {
  invoice_id: number;
  issued_date: string | null;
  queue_position: number;
  changed: boolean;
  status_before: string;
  status_after: string;
  id_card_held: boolean;
  before: BillFigures;
  after: BillFigures;
  payment_applied: number;
  late_fee_added: number;
  /** Rental for extra days on lines with no due date (never a late fee). */
  rental_days_added: number;
  /** Taken off for unused days (back before the return date). */
  early_credit: number;
  discount_added: number;
  discount_reason_en: string | null;
  discount_reason_si: string | null;
  returned_qty: number;
  damaged_qty: number;
  /** What the bill owes after today's returns and discounts, before today's money. */
  owed_now: number;
  allocations: BillAllocation[];
  changes: BillChange[];
  lines: BillLine[];
  paid_off: boolean;
  ready_to_close: boolean;
}

export interface SettlementTotals {
  owed_before: number;
  owed_after: number;
  /** Sum of `owed_now`: what "Pay everything" means. */
  owed_now: number;
  machines_out_before: number;
  machines_out_after: number;
  returned_qty: number;
  damaged_qty: number;
  payment_total: number;
  wallet_used: number;
  leftover_amount: number;
  leftover_mode: LeftoverMode;
  late_fees_added: number;
  extra_days_added: number;
  /** Paid more than the bills now cost: to hand back. */
  give_back: number;
  discount_total: number;
  affected_bills_count: number;
}

export interface SettlementPreview {
  customer_id: number;
  customer_name: string;
  return_date: string | null;
  split_rule: SplitRule;
  cheaper: { available: boolean; saving: number; total_late_fees: number };
  totals: SettlementTotals;
  bills: PreviewBill[];
  summary: { en: string; si: string };
  preview_version: string;
}

export interface SavedSettlement extends SettlementPreview {
  settlement_id: number;
  settled_at: string | null;
  staff_name: string | null;
  is_voided: boolean;
}

export interface CompleteBillsResponse {
  completed_invoice_ids: number[];
  count: number;
}
