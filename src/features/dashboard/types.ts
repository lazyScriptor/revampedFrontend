import type { CustomerBadgeData } from "@/features/customers/components/CustomerBadge";
import type { CallFilterKey, LastCallSummary } from "@/features/collections/types";
import type { Period } from "@/lib/dates";

// ============================================================================
// LAYOUT & CONFIG
// ============================================================================
export interface LayoutItem {
  i: string;      // widget_key
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  static?: boolean;
}

export interface GlobalFilters {
  /** The date button in use; "own" = typed dates. The dates follow the button from day to day. */
  period?: Period | "own";
  startDate: string;   // YYYY-MM-DD
  endDate: string;     // YYYY-MM-DD
  warehouseId: number | null;
}

export interface WidgetDefinition {
  widget_key: string;
  display_name: string;
  description: string;
  /** The right needed to see the card; any one of a list. */
  required_permission: string | string[] | null;
  default_w: number;
  default_h: number;
  min_w: number;
  min_h: number;
}

export interface DashboardConfig {
  layout: LayoutItem[];
  savedFilters: GlobalFilters;
  widgetCatalog: WidgetDefinition[];
  source: 'user' | 'role_template' | 'default';
}

// ============================================================================
// WIDGET DATA SHAPES
// ============================================================================
export interface KPIData {
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  outstandingDebt: number;
  activeRentalsCount: number;
  revenueTrend: { date: string; revenue: number }[];
  expenseTrend?: { date: string; expense: number }[];
  grossRevenue?: number;
  totalRefunds?: number;
  capitalPurchases?: number;
  depreciation?: number;
  /** false: no expense is written down for these dates, so `netProfit` is not a profit. */
  expensesEntered?: boolean;
  /** `outstandingDebt` in two parts: already on a bill, and extra days still running. */
  outstandingBilled?: number;
  outstandingRunning?: number;
  /** Every bill not finished: machines still out + everything back. */
  openBillsCount?: number;
  waitingBillsCount?: number;
}

export interface SparklinePoint {
  date: string;
  rented: number;
  utilization: number;
}

export interface UtilizationData {
  sparklineData: SparklinePoint[];
  currentRate: number;
  totalOwned: number;
}

export interface ReturnItem {
  line_id: number;
  invoice_id: number;
  customer_id?: number;
  first_name: string;
  last_name: string;
  company_name: string | null;
  customer_type: 'Individual' | 'Business';
  phone_number: string;
  equipment_name: string;
  expected_return_date: string;
  borrow_quantity: number;
  days_overdue: number;
  last_call?: LastCallSummary | null;
  badge?: CustomerBadgeData | null;
}

export interface ReturnsData {
  items: ReturnItem[];
  total: number;
  overdueCount: number;
  callCounts?: Partial<Record<CallFilterKey, number>>;
  callFilterCounts?: Partial<Record<CallFilterKey, number>>;
}

export interface MaintenanceItem {
  log_id: number;
  defective_quantity: number;
  pending_quantity: number;
  repaired_quantity: number;
  repair_status: 'Pending Assignment' | 'In Repair' | 'Partially Resolved';
  reported_date: string;
  defect_description: string | null;
  equipment_name: string;
  serial_number: string;
  category_name: string;
  tech_first_name: string | null;
  tech_last_name: string | null;
}

export interface MaintenanceQueueData {
  items: MaintenanceItem[];
  total: number;
  pendingCount: number;
}

export type OpenInvoicesView = 'money' | 'returns';

export type OpenInvoiceAgeDays = 0 | 7 | 14 | 30 | 90;

export type OpenInvoiceBucketKey = '0_7' | '8_14' | '15_30' | '31_90' | '90_plus';

export interface OpenInvoiceBucket {
  key: OpenInvoiceBucketKey;
  count: number;
  owed: number;
}

export interface OpenInvoiceItemOut {
  name: string;
  qty: number;
}

export interface OpenInvoiceRow {
  invoice_id: number;
  issued_date: string | null;
  age_days: number;
  status: string;
  customer: {
    customer_id: number;
    name: string;
    phone_number: string | null;
    badge?: CustomerBadgeData | null;
  };
  live_total: number;
  paid: number;
  owed: number;
  accrued_charges: number;
  units_out: number;
  items_out: OpenInvoiceItemOut[];
  earliest_due_date: string | null;
  days_overdue: number;
  /** All lines still out are open-ended rentals (no due date to be late against). */
  open_ended?: boolean;
  is_unpaid: boolean;
  has_items_out: boolean;
  last_call?: LastCallSummary | null;
}

export interface OpenInvoicesSummary {
  money: {
    count: number;
    owed: number;
    owedWithItemsOut: number;
    accruedCharges: number;
  };
  returns: {
    count: number;
    unitsOut: number;
    overdueCount: number;
  };
  both: {
    count: number;
    owed: number;
  };
}

export interface OpenInvoicesData {
  summary: OpenInvoicesSummary;
  buckets: OpenInvoiceBucket[];
  rows: OpenInvoiceRow[];
  totalCount: number;
  callCounts?: Partial<Record<CallFilterKey, number>>;
  /** What the server actually calls the call counts. */
  callFilterCounts?: Partial<Record<CallFilterKey, number>>;
}

// ============================================================================
// TEMPLATES
// ============================================================================
export interface DashboardTemplate {
  template_id: number;
  template_name: string;
  role_id: number | null;
  layout_json: LayoutItem[];
  is_active: boolean;
  Role?: { role_id: number; role_name: string };
  Creator?: { user_id: number; first_name: string; last_name: string };
}
