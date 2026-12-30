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

export interface CustomerRisk {
  customer_id: number;
  name: string;
  level: RiskLevel;
  reason: "blocked" | "days" | "limit" | null;
  days: number;
  owes: number;
  limit: number;
  is_new: boolean;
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
    queryFn: async () => ((await api.get("/customers/call-today")) as any).data as { steps: number[]; customers: CallTodayRow[] },
    staleTime: 30_000,
  });
