import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useDashboardMoney } from "@/features/accounting/utils/currency";
import { tenantToday } from "@/lib/dates";
import { useDashboardStore } from "@/stores/useDashboardStore";
import { useDashboardKPIs } from "../hooks/useDashboardHooks";
import { fillDays, trendChange } from "../lib/figures";
import { DashCard } from "../components/DashCard";
import { Compare } from "../components/Compare";
import { DayColumns, DayTable } from "../components/MoneyDays";
import { WIDGET_META } from "../components/widgetMeta";
import { useShopTimeZone } from "../components/useShopTimeZone";
import { nums } from "../components/look";

export default function RevenueKPIWidget() {
  const { t } = useTranslation();
  const { full } = useDashboardMoney();
  const timeZone = useShopTimeZone();
  const { data, isLoading, isError, isFetching, refetch } = useDashboardKPIs();
  const meta = WIDGET_META.revenue_kpi;
  const { startDate, endDate } = useDashboardStore((s) => s.globalFilters);

  const today = tenantToday(timeZone || undefined);
  const days = data ? fillDays(data.revenueTrend ?? [], startDate, endDate) : [];
  const change = trendChange(data?.revenueTrend);
  const amount = data && (
    <Typography sx={{ fontSize: 26, "@container (max-width: 240px)": { fontSize: 22 }, fontWeight: 800, lineHeight: 1.15, whiteSpace: "nowrap", ...nums }}>{full(data.totalRevenue)}</Typography>
  );

  return (
    <DashCard
      icon={meta.icon}
      title={t(meta.title)}
      covers="filter"
      wholeShop
      loading={isLoading}
      error={isError && !data}
      onRetry={() => refetch()}
      busy={isFetching}
      big={
        <Box sx={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {amount}
          <Compare change={change} today={today} />
          <Box sx={{ height: 260 }}>
            <DayColumns days={days} today={today} />
          </Box>
          <DayTable days={days} />
        </Box>
      }
    >
      <Box sx={{ height: "100%", display: "flex", flexDirection: "column", "& p": { flexShrink: 0 } }}>
        {amount}
        <Box sx={{ flex: 1, minHeight: 14, maxHeight: 160, mt: "auto" }}>
          <DayColumns days={days} today={today} mini />
        </Box>
      </Box>
    </DashCard>
  );
}
