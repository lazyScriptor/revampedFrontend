import { useState } from "react";
import { Box, ButtonBase } from "@mui/material";
import BarChartIcon from "@mui/icons-material/BarChart";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/ui/pictures";
import { useDashboardMoney } from "@/features/accounting/utils/currency";
import { tenantToday } from "@/lib/dates";
import { useDashboardStore } from "@/stores/useDashboardStore";
import { useDashboardKPIs } from "../hooks/useDashboardHooks";
import { fillDays, plain, trendChange } from "../lib/figures";
import { DashCard } from "../components/DashCard";
import { StatTile } from "../components/StatTile";
import { Compare } from "../components/Compare";
import { DayColumns, DayTable, bestOf } from "../components/MoneyDays";
import { MonthCalendar } from "../components/MonthCalendar";
import { WIDGET_META } from "../components/widgetMeta";
import { useShopTimeZone } from "../components/useShopTimeZone";
import { useDates } from "../components/useDates";

/** Money for each day: what came in, or (`out`) what was written down in Expenses. */
export default function RevenueTrendChart({ out = false }: { out?: boolean }) {
  const { t } = useTranslation();
  const { format } = useDates();
  const { full } = useDashboardMoney();
  const timeZone = useShopTimeZone();
  const { startDate, endDate } = useDashboardStore((s) => s.globalFilters);
  const { data, isLoading, isError, isFetching, refetch } = useDashboardKPIs();
  const [view, setView] = useState<"columns" | "calendar">("columns");
  const meta = out ? WIDGET_META.expense_trend_chart : WIDGET_META.revenue_trend_chart;

  const today = tenantToday(timeZone || undefined);
  const trend = (out ? data?.expenseTrend?.map((d) => ({ date: d.date, revenue: d.expense })) : data?.revenueTrend) ?? [];
  const days = data ? fillDays(trend, startDate, endDate) : [];
  const total = days.reduce((sum, d) => sum + d.value, 0);
  const best = bestOf(days);

  const bestWord = out ? "dashboard.simple.mostDay" : "dashboard.simple.bestDay";

  const choice = (key: "columns" | "calendar", icon: React.ReactNode) => (
    <ButtonBase
      aria-pressed={view === key}
      onClick={() => setView(key)}
      sx={{ minHeight: 40, px: "10px", gap: "6px", borderRadius: "8px", fontSize: 13, fontWeight: 700, bgcolor: view === key ? "background.paper" : "transparent", color: view === key ? "text.primary" : "text.secondary", "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" } }}
    >
      {icon}
      {t(`dashboard.simple.${key}`)}
    </ButtonBase>
  );

  const tiles = (
    <>
      <StatTile icon={<Icon name="cash" size={18} />} value={full(total)} label={t("dashboard.simple.total")} />
      <StatTile
        icon={<Icon name="star" size={18} />}
        value={plain(best?.value ?? 0)}
        label={best ? `${t(bestWord)} · ${format(best.date)}` : t(bestWord)}
      />
      <StatTile icon={<Icon name="cal" size={18} />} value={plain(days.length ? total / days.length : 0)} label={t("dashboard.simple.average")} />
    </>
  );

  const picture = (height: number | "auto") => (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "6px", height: height === "auto" ? "100%" : "auto" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
        <Box sx={{ display: "flex", p: "2px", borderRadius: "10px", bgcolor: "surface.muted" }}>
          {choice("columns", <BarChartIcon sx={{ fontSize: 18 }} />)}
          {choice("calendar", <Icon name="cal" size={16} />)}
        </Box>
      </Box>
      {view === "columns" ? (
        <>
          <Box sx={height === "auto" ? { flex: 1, minHeight: 110 } : { height }}>
            <DayColumns days={days} today={today} />
          </Box>
          <Box sx={{ display: "flex", gap: "6px", flexShrink: 0 }}>{tiles}</Box>
        </>
      ) : (
        // Side by side when the card is wide enough, so the month and the totals both fit.
        <Box sx={{ display: "flex", flexDirection: "column", gap: "6px", "@container (min-width: 440px)": { flexDirection: "row", alignItems: "stretch" } }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <MonthCalendar days={days} today={today} />
          </Box>
          <Box sx={{ display: "flex", gap: "6px", "@container (min-width: 440px)": { flexDirection: "column", justifyContent: "center", width: 128, "& > *": { flex: "0 0 auto", minHeight: 0 }, "& [aria-hidden]": { display: "none" } } }}>{tiles}</Box>
        </Box>
      )}
    </Box>
  );

  return (
    <DashCard
      icon={meta.icon}
      title={t(meta.title)}
      covers="filter"
      wholeShop
      skeleton="chart"
      loading={isLoading}
      error={isError && !data}
      onRetry={() => refetch()}
      busy={isFetching}
      empty={data && trend.length === 0 ? { icon: <Icon name="cash" size={36} />, words: t("dashboard.simple.nothingYet") } : null}
      big={
        <Box sx={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {picture(320)}
          {!out && <Compare change={trendChange(trend)} today={today} />}
          <DayTable days={days} />
        </Box>
      }
    >
      {picture("auto")}
    </DashCard>
  );
}
