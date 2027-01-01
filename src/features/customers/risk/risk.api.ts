import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { LastCallSummary } from "@/features/collections/types";

// Green, yellow, red: may this customer get a new bill? The server decides; this only shows it.

export type RiskLevel = "green" | "yellow" | "red";
export type RiskMode = "off" | "warn" | "block";

export interface RiskBill {
  invoice_id: number;
  owes: number;
  unpaid_days: number;
  days_out: number;
  late_days: number;
  out: boolean;
}

export type PayEvery = "week" | "two_weeks" | "month";

/** "Rs. 5,000 every week": the server works out from the payments whether it is kept. */
export interface PaymentPlan {
  plan_id: number;
  amount: number;
  every: PayEvery;
  first_on: string;
  /** ok: nothing to pay yet. today: pay today. missed: a payment day went by. */
  state: "ok" | "today" | "missed";
  /** The payment day this is about: the next one, today, or the one missed. */
  on: string;
  to_pay: number;
  paid: number;
  owes: number;
  missed_before: number;
}

export interface CustomerRisk {
  customer_id: number;
  name: string;
  level: RiskLevel;
  reason: "blocked" | "days" | "limit" | "plan" | "plan_missed" | null;
  days: number;
  owes: number;
  limit: number;
  is_new: boolean;
  plan?: PaymentPlan | null;
  bills: RiskBill[];
}

export interface NewBillRisk {
  mode: RiskMode;
  risk: CustomerRisk | null;
  needs_code: boolean;
  approvers: { user_id: number; display_name: string }[];
}

export interface RiskSettings {
  mode: RiskMode;
  askReturnDay: boolean;
  warnDays: number;
  stopDays: number;
  limitMin: number;
  limitMax: number;
}

export interface CallTodayRow {
  customer_id: number;
  name: string;
  phone: string | null;
  address: string | null;
  level: RiskLevel;
  days: number;
  /** 0 = only its return day has passed. */
  step: number;
  owes: number;
  plan?: PaymentPlan | null;
  bills: RiskBill[];
  last_call: LastCallSummary | null;
}

export const RISK_KEY = ["customer-risk"] as const;

/** Always asked again: a payment taken a moment ago must turn the colour green. */
export const newBillRiskQuery = (customerId: number, forId?: number | null) =>
  queryOptions({
    queryKey: [...RISK_KEY, "bill", customerId, forId ?? null],
    queryFn: async (): Promise<NewBillRisk | null> => {
      const res: any = await api.get(`/customers/${customerId}/risk`, { params: forId ? { for: forId } : {} });
      return res?.data?.mode ? res.data : null;
    },
    staleTime: 0,
    retry: 1,
  });

export const useNewBillRisk = (customer: any | null, forId?: number | null) =>
  useQuery({ ...newBillRiskQuery(Number(customer?.customer_id) || 0, forId), enabled: Boolean(customer?.customer_id) && !customer?.is_walk_in });

const settingsKey = [...RISK_KEY, "settings"] as const;

export const useRiskSettings = () =>
  useQuery({
    queryKey: settingsKey,
    queryFn: async (): Promise<RiskSettings | null> => {
      const res: any = await api.get("/config/customer-risk");
      return res?.data?.mode ? res.data : null;
    },
    staleTime: 60_000,
    retry: 1,
  });

export const useSaveRiskSettings = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<RiskSettings>): Promise<RiskSettings> => ((await api.put("/config/customer-risk", patch)) as any).data,
    onSuccess: (saved) => {
      client.setQueryData(settingsKey, saved);
      void client.invalidateQueries({ queryKey: [...RISK_KEY, "bill"] });
    },
  });
};

export const useCallToday = () =>
  useQuery({
    queryKey: [...RISK_KEY, "call-today"],
    queryFn: async () => ((await api.get("/customers/call-today")) as any).data as { steps: number[]; customers: CallTodayRow[]; paying?: CallTodayRow[] },
    staleTime: 30_000,
  });

const useAfterPlan = () => {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: RISK_KEY });
};
export const useSavePlan = (customerId: number) => {
  const onSuccess = useAfterPlan();
  return useMutation({ mutationFn: (body: { amount: number; every: PayEvery; first_on: string }) => api.put(`/customers/${customerId}/payment-plan`, body), onSuccess });
};
export const useStopPlan = (customerId: number) => {
  const onSuccess = useAfterPlan();
  return useMutation({ mutationFn: () => api.delete(`/customers/${customerId}/payment-plan`), onSuccess });
};
