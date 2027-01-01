import { useFeature } from "@/features/plan/usePlan";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/useAuthStore";
import {
  applyTierSuggestion,
  dismissTierSuggestion,
  fetchCustomerTierHistory,
  fetchTierSettings,
  fetchTierSummary,
  previewTierSettings,
  removeCustomerTierOverride,
  revertTierSettings,
  setCustomerTierOverride,
  updateTierSettings,
  type TierSettings,
} from "../api/customerTiers.api";

export const TIER_QUERY_KEYS = {
  settings: ["customer-tiers", "settings"] as const,
  summary: (params?: { from?: string; to?: string }) => ["customer-tiers", "summary", params ?? {}] as const,
  history: (customerId: number | null) => ["customer-tiers", "history", customerId] as const,
};

export const useTierSettings = (enabled = true) =>
  useQuery({
    queryKey: TIER_QUERY_KEYS.settings,
    queryFn: fetchTierSettings,
    enabled,
    staleTime: 60 * 1000,
  });

export const useTierSummary = (params?: { from?: string; to?: string }, enabled = true) => {
  const canView = useAuthStore((s) => s.hasPermission("customer:view"));
  const levelsOn = useFeature("customers.levels");
  return useQuery({
    queryKey: TIER_QUERY_KEYS.summary(params),
    queryFn: () => fetchTierSummary(params),
    enabled: enabled && canView && levelsOn,
    staleTime: 5 * 60 * 1000,
  });
};

export const useCustomerTierHistory = (customerId: number | null, enabled = true) =>
  useQuery({
    queryKey: TIER_QUERY_KEYS.history(customerId),
    queryFn: () => fetchCustomerTierHistory(customerId as number),
    enabled: Boolean(customerId) && enabled,
    staleTime: 60 * 1000,
  });

const invalidateAllTierData = (qc: ReturnType<typeof useQueryClient>, customerId?: number) => {
  void qc.invalidateQueries({ queryKey: ["customer-tiers"] });
  void qc.invalidateQueries({ queryKey: ["customers"] });
  void qc.invalidateQueries({ queryKey: ["pos-customer-search"] });
  void qc.invalidateQueries({ queryKey: ["dashboard"] });
  if (customerId) {
    void qc.invalidateQueries({ queryKey: ["customer", customerId] });
  }
};

export const useUpdateTierSettings = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (settings: TierSettings) => updateTierSettings(settings),
    onSuccess: () => invalidateAllTierData(qc),
  });
};

export const usePreviewTierSettings = () =>
  useMutation({
    mutationFn: (settings: TierSettings) => previewTierSettings(settings),
  });

export const useApplyTierSuggestion = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => applyTierSuggestion(),
    onSuccess: () => invalidateAllTierData(qc),
  });
};

export const useDismissTierSuggestion = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => dismissTierSuggestion(),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: TIER_QUERY_KEYS.settings });
    },
  });
};

export const useRevertTierSettings = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (historyId: number) => revertTierSettings(historyId),
    onSuccess: () => invalidateAllTierData(qc),
  });
};

export const useSetCustomerTierOverride = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      customerId,
      level,
      reason,
      until,
    }: {
      customerId: number;
      level: number;
      reason: string;
      until?: string | null;
    }) => setCustomerTierOverride(customerId, { level, reason, until }),
    onSuccess: (_data, vars) => invalidateAllTierData(qc, vars.customerId),
  });
};

export const useRemoveCustomerTierOverride = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (customerId: number) => removeCustomerTierOverride(customerId),
    onSuccess: (_data, customerId) => invalidateAllTierData(qc, customerId),
  });
};
