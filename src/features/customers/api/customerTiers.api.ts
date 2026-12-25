import { api } from "@/lib/api";

export type TierColorToken =
  | "amber"
  | "brand"
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "neutral";

export type TierIconToken =
  | "star"
  | "check"
  | "dot"
  | "seed"
  | "crown"
  | "shield"
  | "bolt"
  | "repeat"
  | "user";

export interface TierDefinition {
  level: number;
  key?: string;
  name: { en: string; si?: string };
  color: TierColorToken;
  icon: TierIconToken;
  min_amount: number;
  min_bills: number | null;
  combine: "either" | "both";
}

export interface TierSettings {
  enabled: boolean;
  line_mode: "fixed" | "rank";
  rank_shares: number[];
  monthly_check: boolean;
  metric: "points" | "paid" | "billed";
  points: { rupees_per_point: number; points_per_visit: number };
  window_days: number;
  tiers: TierDefinition[];
  downgrade_grace_days: number;
  unpaid_cap: {
    enabled: boolean;
    max_owed: number;
    max_days_since_payment: number;
    cap_at_level: number;
  };
  blacklisted_level: number;
  show_on: {
    pos: boolean;
    customer_list: boolean;
    invoices: boolean;
    call_popup: boolean;
    reports: boolean;
    dashboard?: boolean;
  };
}

export interface TierSuggestion {
  created_at: string;
  reason_code: string;
  reason_params?: Record<string, any>;
  reason_message?: string;
  total_customers: number;
  proposed_tiers: TierDefinition[];
  before_counts: Record<string, number>;
  after_counts: Record<string, number>;
  moved_count: number;
}

export interface TierSettingsHistoryEntry {
  history_id: number;
  previous_settings: TierSettings;
  new_settings: TierSettings;
  source: string;
  customers_moved: number;
  changed_by: number | null;
  createdAt: string;
  ChangedByUser?: {
    user_id: number;
    username: string;
    first_name?: string;
    last_name?: string;
  } | null;
}

export interface TierSettingsResponse {
  settings: TierSettings;
  suggestion: TierSuggestion | null;
  history: TierSettingsHistoryEntry[];
}

export interface TierBucketSummary {
  level: number;
  key?: string;
  name: string;
  color: TierColorToken;
  icon: TierIconToken;
  customer_count: number;
  customer_share_pct: number;
  paid_total?: number;
  billed_total?: number;
  metric_total: number;
  revenue_share_pct: number;
  owed_total: number;
}

export interface TierPreviewResponse {
  tiers: TierBucketSummary[];
  total_customers: number;
  total_metric: number;
  total_owed: number;
  moved_count: number;
  changes: Array<{
    customer_id: number;
    display_name: string;
    from_level: number | null;
    from_name: string | null;
    to_level: number;
    to_name: string | null;
    reason: string;
    metric_value: number;
    bill_count: number;
  }>;
}

export interface TierSummaryResponse {
  enabled: boolean;
  line_mode: "fixed" | "rank";
  metric: "points" | "paid" | "billed";
  window_days: number;
  show_on: TierSettings["show_on"];
  from: string;
  to: string;
  total_customers: number;
  unranked_count: number;
  total_paid: number;
  total_billed: number;
  total_owed: number;
  tiers: TierBucketSummary[];
}

export interface CustomerTierHistoryItem {
  history_id: number;
  customer_id: number;
  from_level: number | null;
  to_level: number;
  from_name: string | null;
  from_color: TierColorToken | null;
  to_name: string | null;
  to_color: TierColorToken | null;
  reason: string;
  metric_value: number | null;
  changed_by: number | null;
  createdAt: string;
  ChangedByUser?: {
    user_id: number;
    username: string;
    first_name?: string;
    last_name?: string;
  } | null;
}

export interface CustomerTierFields {
  tier_enabled?: boolean;
  tier_level?: number | null;
  tier_key?: string | null;
  tier_name?: string | null;
  tier_name_en?: string | null;
  tier_name_si?: string | null;
  tier_color?: TierColorToken | string | null;
  tier_icon?: TierIconToken | string | null;
  tier_pinned?: boolean;
  tier_auto_level?: number | null;
  tier_auto_name?: string | null;
  tier_override_level?: number | null;
  tier_override_reason?: string | null;
  tier_override_until?: string | null;
  tier_since?: string | null;
  tier_metric_value?: number | null;
  tier_bill_count?: number | null;
  tier_window_days?: number;
  tier_metric?: "points" | "paid" | "billed";
  tier_show_on?: TierSettings["show_on"];
  next_tier?: {
    level: number;
    key?: string;
    name: string;
    name_en?: string;
    name_si?: string;
    color: string;
    min_amount: number;
    min_bills: number | null;
    combine: "either" | "both";
    amount_needed: number;
    bills_needed: number | null;
  } | null;
  /** All money ever received, without cancelled payments and refunds. */
  lifetime_paid?: number | null;
  /** Shop days with a bill. */
  lifetime_visits?: number | null;
  /** Unpaid on bills where every machine is back. */
  returned_owed?: number | null;
  damage_bills?: number | null;
  damage_warning?: boolean;
  /** False when the 5 stars are only the starting value. */
  is_rated?: boolean;
}

const unwrap = <T>(res: any): T => (res?.data !== undefined ? res.data : res) as T;

export const fetchTierSettings = async (): Promise<TierSettingsResponse> => {
  const res = await api.get("/customer-tiers/settings");
  return unwrap<TierSettingsResponse>(res);
};

export const updateTierSettings = async (
  settings: TierSettings,
): Promise<{ settings: TierSettings; job: any }> => {
  const res = await api.put("/customer-tiers/settings", settings);
  return unwrap<{ settings: TierSettings; job: any }>(res);
};

export const previewTierSettings = async (
  settings: TierSettings,
): Promise<TierPreviewResponse> => {
  const res = await api.post("/customer-tiers/preview", settings);
  return unwrap<TierPreviewResponse>(res);
};

export const applyTierSuggestion = async (): Promise<{ settings: TierSettings; job: any }> => {
  const res = await api.post("/customer-tiers/suggestion/apply");
  return unwrap<{ settings: TierSettings; job: any }>(res);
};

export const dismissTierSuggestion = async (): Promise<{ suggestion: null }> => {
  const res = await api.delete("/customer-tiers/suggestion");
  return unwrap<{ suggestion: null }>(res);
};

export const revertTierSettings = async (
  historyId: number,
): Promise<{ settings: TierSettings; job: any }> => {
  const res = await api.post(`/customer-tiers/settings/revert/${historyId}`);
  return unwrap<{ settings: TierSettings; job: any }>(res);
};

export const fetchTierSummary = async (params?: {
  from?: string;
  to?: string;
}): Promise<TierSummaryResponse> => {
  const res = await api.get("/customer-tiers/summary", { params });
  return unwrap<TierSummaryResponse>(res);
};

export const setCustomerTierOverride = async (
  customerId: number,
  payload: { level: number; reason: string; until?: string | null },
): Promise<any> => {
  const res = await api.put(`/customers/${customerId}/tier-override`, payload);
  const body = unwrap<any>(res);
  return body?.customer || body;
};

export const removeCustomerTierOverride = async (customerId: number): Promise<any> => {
  const res = await api.delete(`/customers/${customerId}/tier-override`);
  const body = unwrap<any>(res);
  return body?.customer || body;
};

export const fetchCustomerTierHistory = async (
  customerId: number,
): Promise<CustomerTierHistoryItem[]> => {
  const res = await api.get(`/customers/${customerId}/tier-history`);
  const body = unwrap<any>(res);
  return body?.history || [];
};
