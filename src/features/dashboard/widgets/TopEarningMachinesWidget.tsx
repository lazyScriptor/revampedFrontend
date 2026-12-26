import { TONE } from "@/app/tones";
import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { MachinePicture } from "@/components/ui/pictures";
import { useDashboardMoney } from "@/features/accounting/utils/currency";
import type { PerfMachine } from "@/features/reports/equipment/performance.types";
import { useEquipmentInsights } from "../hooks/useDashboardHooks";
import { plain } from "../lib/figures";
import { DashCard } from "../components/DashCard";
import { DataTable } from "../components/DataTable";
import { RankBars } from "../components/RankBars";
import { WIDGET_META } from "../components/widgetMeta";
import { nums } from "../components/look";

/** How much of the price has come back, on a bar that ends at 100%. */
function EarnedBack({ pct }: { pct: number | null }) {
  if (pct === null || pct === undefined) return <span>–</span>;
  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: "6px", ...nums }}>
      <Box sx={{ width: 64, height: 8, bgcolor: "surface.muted", borderRadius: "4px", overflow: "hidden" }}>
        <Box data-testid="payback-bar" sx={{ height: "100%", width: `${Math.max(0, Math.min(100, pct))}%`, bgcolor: pct >= 100 ? TONE.good : "primary.main" }} />
      </Box>
      {pct}%
    </Box>
  );
}

export default function TopEarningMachinesWidget() {
  const { t } = useTranslation();
  const { full } = useDashboardMoney();
  const { data, isLoading, isError, isFetching, refetch } = useEquipmentInsights();
  const meta = WIDGET_META.top_earning_machines;

  const machines = data?.topEarners ?? [];
  const head = `${t("dashboard.simple.billed")} (${full(0).split(" ")[0]})`;
  const bar = (m: PerfMachine) => ({
    key: m.equipment_id,
    picture: <MachinePicture name={m.name} seed={m.equipment_id} size={34} />,
    name: m.name,
    value: m.revenue,
    valueText: plain(m.revenue),
    sub: t("dashboard.simple.times", { count: m.rentals }),
  });
  const caption = <Typography sx={{ fontSize: 12, fontWeight: 700, color: "text.secondary", textAlign: "right" }}>{head}</Typography>;

  return (
    <DashCard
      icon={meta.icon}
      title={t(meta.title)}
      covers="filter"
      skeleton="list"
      loading={isLoading}
      error={isError && !data}
      onRetry={() => refetch()}
      busy={isFetching}
      empty={data && machines.length === 0 ? { icon: meta.icon, words: t("dashboard.simple.nothingYet") } : null}
      big={
        <Box sx={{ display: "flex", flexDirection: "column", gap: "16px", maxWidth: 1100, mx: "auto" }}>
          {caption}
          <RankBars rows={machines.map(bar)} medals />
          <DataTable
            rows={machines}
            rowKey={(m) => m.equipment_id}
            fields={[
              { label: t("dashboard.simple.machine"), value: (m) => m.name },
              { label: t("dashboard.simple.serial"), value: (m) => m.serial ?? "" },
              { label: t("dashboard.simple.depot"), value: (m) => m.warehouse ?? "" },
              { label: head, value: (m) => m.revenue, show: (m) => plain(m.revenue), right: true },
              { label: t("dashboard.simple.rentedTimes"), value: (m) => m.rentals, right: true },
              { label: t("dashboard.simple.daysRented"), value: (m) => m.daysRented, right: true },
              { label: t("dashboard.simple.used"), value: (m) => m.utilizationPct, show: (m) => `${m.utilizationPct}%`, right: true },
              { label: t("dashboard.simple.price"), value: (m) => m.purchaseCost, show: (m) => (m.purchaseCost ? plain(m.purchaseCost) : "–"), right: true },
              { label: t("dashboard.simple.earnedBack"), value: (m) => m.paybackPct ?? -1, show: (m) => <EarnedBack pct={m.paybackPct} />, right: true },
            ]}
          />
        </Box>
      }
    >
      {caption}
      <RankBars rows={machines.map(bar)} medals />
    </DashCard>
  );
}
