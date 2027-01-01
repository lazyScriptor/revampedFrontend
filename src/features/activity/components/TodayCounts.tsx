import { Box, Skeleton, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/useAuthStore";
import { ACTIVITY_TYPE_META } from "../constants";
import { ActivityTypeIcon } from "./ActivityTypeIcon";

/** Today's two numbers for a plan without the Activity page: new bills and payments, nothing more. */
export function TodayCounts({ small = false }: { small?: boolean }) {
  const { t } = useTranslation();
  const canView = useAuthStore((s) => s.hasPermission("activity:view"));
  const { data, isError } = useQuery({
    queryKey: ["activity", "today-counts"],
    queryFn: async () => ((await api.get("/activity/counts")) as any).data as { bills: number; payments: number },
    enabled: canView,
    staleTime: 20_000,
    refetchInterval: 60_000,
  });
  if (!canView) return null;
  return (
    <Box data-testid="today-counts" sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: small ? 1 : 1.5 }}>
      {([["invoice_created", data?.bills, "activity.counts.bills"], ["payment", data?.payments, "activity.counts.payments"]] as const).map(([type, n, label]) => (
        <Box key={type} sx={{ display: "flex", alignItems: "center", gap: small ? 1 : 1.5, p: small ? 1.25 : 2.5, borderRadius: 3, border: "1px solid", borderColor: "divider", bgcolor: "background.paper" }}>
          <Box sx={{ width: small ? 32 : 52, height: small ? 32 : 52, borderRadius: "50%", display: "grid", placeItems: "center", flexShrink: 0, color: ACTIVITY_TYPE_META[type].color, bgcolor: `${ACTIVITY_TYPE_META[type].color}22` }}>
            <ActivityTypeIcon type={type} fontSize={small ? "small" : "medium"} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: small ? 22 : 40, fontWeight: 900, lineHeight: 1.05, fontVariantNumeric: "tabular-nums" }}>
              {n ?? (isError ? "–" : <Skeleton width={40} />)}
            </Typography>
            <Typography sx={{ fontSize: small ? 12 : 15, fontWeight: 700, color: "text.secondary" }}>{t(label)}</Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
