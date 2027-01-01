import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { RentalDaySettings } from "./rentalDay";

/** The shop's own length of a rental day (read-only for the shop). */
export const useShopRentalDay = () =>
  useQuery({
    queryKey: ["config", "rental-day"],
    queryFn: async () => ((await api.get("/config/rental-day")) as { data: RentalDaySettings }).data,
    staleTime: 5 * 60 * 1000,
  });

/** Super admin: one shop's length of a rental day. */
export const useTenantRentalDay = (tenantId: string | null) =>
  useQuery({
    queryKey: ["sa-tenant-rental-day", tenantId],
    queryFn: async () => ((await api.get(`/super-admin/tenants/${tenantId}/rental-day`)) as { data: RentalDaySettings }).data,
    enabled: !!tenantId,
  });

export const useSaveTenantRentalDay = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ tenantId, graceMinutes, onlyDaysUsed }: { tenantId: string; graceMinutes?: number; onlyDaysUsed?: boolean }) =>
      ((await api.put(`/super-admin/tenants/${tenantId}/rental-day`, { grace_minutes: graceMinutes, only_days_used: onlyDaysUsed })) as { data: RentalDaySettings }).data,
    onSuccess: (_data, { tenantId }) => {
      qc.invalidateQueries({ queryKey: ["sa-tenant-rental-day", tenantId] });
    },
  });
};
