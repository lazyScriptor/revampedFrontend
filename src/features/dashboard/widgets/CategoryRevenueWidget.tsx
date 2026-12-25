import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon, MachinePicture } from "@/components/ui/pictures";
import { useDashboardMoney } from "@/features/accounting/utils/currency";
import { useEquipmentInsights } from "../hooks/useDashboardHooks";
import { plain } from "../lib/figures";
import { DashCard } from "../components/DashCard";
import { DataTable } from "../components/DataTable";
import { RankBars } from "../components/RankBars";
import { WIDGET_META } from "../components/widgetMeta";

/** Bars on the card before the rest is folded into one. */
const SHOWN = 5;

export default function CategoryRevenueWidget() {
  const { t } = useTranslation();
  const { full } = useDashboardMoney();
  const { data, isLoading, isError, isFetching, refetch } = useEquipmentInsights();
  const meta = WIDGET_META.category_revenue;

  const all = [...(data?.families ?? [])].sort((a, b) => b.revenue - a.revenue);
  const earning = all.filter((f) => f.revenue > 0);
  const head = `${t("dashboard.simple.billed")} (${full(0).split(" ")[0]})`;
  const bar = (f: (typeof all)[number]) => ({
    key: f.name,
    picture: <MachinePicture name={f.name} category={f.name} size={34} />,
    name: f.name,
    value: f.revenue,
    valueText: plain(f.revenue),
  });
  const rest = earning.slice(SHOWN);
  const others = rest.reduce((sum, f) => sum + f.revenue, 0);
  const rows = [
    ...earning.slice(0, SHOWN).map(bar),
    ...(rest.length
      ? [{ key: "__others", picture: <Box sx={{ width: 34, height: 34, flexShrink: 0, borderRadius: "11px", display: "grid", placeItems: "center", bgcolor: "surface.muted" }}><Icon name="more" size={18} /></Box>, name: t("dashboard.simple.others"), value: others, valueText: plain(others) }]
      : []),
  ];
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
      empty={data && earning.length === 0 ? { icon: meta.icon, words: t("dashboard.simple.nothingYet") } : null}
      big={
        <Box sx={{ display: "flex", flexDirection: "column", gap: "16px", maxWidth: 960, mx: "auto" }}>
          {caption}
          <RankBars rows={earning.map(bar)} />
          <DataTable
            rows={all}
            rowKey={(f) => f.name}
            fields={[
              { label: t("dashboard.simple.kind"), value: (f) => f.name },
              { label: head, value: (f) => f.revenue, show: (f) => plain(f.revenue), right: true },
              { label: t("dashboard.simple.rentedTimes"), value: (f) => f.rentals, right: true },
              { label: t("dashboard.simple.units"), value: (f) => f.units, right: true },
              { label: t("dashboard.simple.machines"), value: (f) => f.machines, right: true },
              { label: t("dashboard.simple.used"), value: (f) => f.utilizationPct, show: (f) => `${f.utilizationPct}%`, right: true },
            ]}
          />
        </Box>
      }
    >
      {caption}
      <RankBars rows={rows} />
    </DashCard>
  );
}
