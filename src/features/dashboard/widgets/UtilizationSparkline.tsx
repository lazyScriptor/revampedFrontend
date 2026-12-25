import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useUtilizationSparkline } from "../hooks/useDashboardHooks";
import { filledOfTen, plain } from "../lib/figures";
import { DashCard } from "../components/DashCard";
import { Columns } from "../components/Columns";
import { DataTable } from "../components/DataTable";
import { TenMachines } from "../components/TenMachines";
import { WIDGET_META } from "../components/widgetMeta";
import { useDates } from "../components/useDates";
import { nums } from "../components/look";

export default function UtilizationSparkline() {
  const { t } = useTranslation();
  const { format } = useDates();
  const { data, isLoading, isError, isFetching, refetch } = useUtilizationSparkline();
  const meta = WIDGET_META.utilization_sparkline;

  const points = data?.sparklineData ?? [];
  const rate = data?.currentRate ?? 0;
  const rented = points[points.length - 1]?.rented ?? 0;
  const owned = data?.totalOwned ?? 0;
  const filled = filledOfTen(rented, owned);

  const picture = (chartHeight: number | "auto") => (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "8px", height: chartHeight === "auto" ? "100%" : "auto" }}>
      <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
        <Typography sx={{ fontSize: 22, fontWeight: 800, ...nums }}>{t("dashboard.simple.ofWorking", { rented: plain(rented), owned: plain(owned) })}</Typography>
        <Typography sx={{ fontSize: 18, fontWeight: 800, color: "text.secondary", ...nums }}>
          {rate}%
        </Typography>
      </Box>
      <TenMachines filled={filled} size={chartHeight === "auto" ? 28 : 56} label={t("dashboard.simple.inTen", { n: filled })} />
      <Box sx={chartHeight === "auto" ? { flex: 1, minHeight: 70 } : { height: chartHeight }}>
        <Columns
          max={100}
          columns={points.map((p) => ({
            key: p.date,
            value: p.utilization,
            label: `${p.utilization}%`,
            axis: format(p.date, { weekday: "short" }),
            tip: `${format(p.date)}: ${p.utilization}% (${t("dashboard.simple.ofOwned", { rented: p.rented, owned })})`,
            testId: `use-${p.date}`,
          }))}
        />
      </Box>
    </Box>
  );

  return (
    <DashCard
      icon={meta.icon}
      title={t(meta.title)}
      covers="last7"
      skeleton="chart"
      loading={isLoading}
      error={isError && !data}
      onRetry={() => refetch()}
      busy={isFetching}
      big={
        <Box sx={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {picture(260)}
          <DataTable
            rows={[...points].reverse()}
            rowKey={(p) => p.date}
            fields={[
              { label: t("dashboard.simple.date"), value: (p) => p.date, show: (p) => format(p.date, { weekday: "short", day: "numeric", month: "short" }) },
              { label: t("dashboard.simple.outCount"), value: (p) => p.rented, right: true },
              { label: t("dashboard.simple.owned"), value: () => owned, right: true },
              { label: t("dashboard.simple.used"), value: (p) => p.utilization, show: (p) => `${p.utilization}%`, right: true },
            ]}
          />
        </Box>
      }
    >
      {picture("auto")}
    </DashCard>
  );
}
