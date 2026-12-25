import { Box, Tooltip, Typography } from "@mui/material";
import HotelOutlinedIcon from "@mui/icons-material/HotelOutlined";
import { useTranslation } from "react-i18next";
import { Icon, MachinePicture } from "@/components/ui/pictures";
import { useDashboardMoney } from "@/features/accounting/utils/currency";
import { useEquipmentInsights } from "../hooks/useDashboardHooks";
import { num, plain } from "../lib/figures";
import { DashCard } from "../components/DashCard";
import { DataTable } from "../components/DataTable";
import { WIDGET_META } from "../components/widgetMeta";
import { C, nums } from "../components/look";

export default function IdleMachinesWidget() {
  const { t } = useTranslation();
  const { full } = useDashboardMoney();
  const { data, isLoading, isError, isFetching, refetch } = useEquipmentInsights();
  const meta = WIDGET_META.idle_machines;

  // Dearest first, as sent. The server sends the dearest ten; the count is of all of them.
  const machines = data?.idleMachines ?? [];
  const count = data?.totals.idleMachines ?? 0;
  const money = machines.reduce((sum, m) => sum + num(m.purchaseCost), 0);

  const head = (
    <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "8px", flexWrap: "wrap", mb: "8px" }}>
      <Typography sx={{ fontSize: 26, fontWeight: 800, lineHeight: 1.1, ...nums }}>{plain(count)}</Typography>
      {money > 0 && (
        <Typography sx={{ fontSize: 13, fontWeight: 700, color: "text.secondary", ...nums }}>
          {count > machines.length ? t("dashboard.simple.dearest", { count: machines.length }) : t("dashboard.simple.sleepingMoney")}: {full(money)}
        </Typography>
      )}
    </Box>
  );

  const tiles = (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))", gap: "8px" }}>
      {machines.map((m) => (
        <Tooltip key={m.equipment_id} title={[m.name, m.serial, m.warehouse].filter(Boolean).join(" · ")}>
          <Box data-testid="idle-tile" tabIndex={0} sx={{ position: "relative", border: "1px solid", borderColor: "divider", borderRadius: "12px", p: "8px 4px 6px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", minWidth: 0 }}>
            <Box sx={{ filter: "grayscale(1)", opacity: 0.6 }}>
              <MachinePicture name={m.name} seed={m.equipment_id} size={48} />
            </Box>
            <Box component="span" aria-hidden="true" sx={{ position: "absolute", top: 4, right: 4, display: "flex", color: "text.secondary" }}>
              <HotelOutlinedIcon sx={{ fontSize: 16 }} />
            </Box>
            <Typography noWrap sx={{ fontSize: 13, fontWeight: 700, maxWidth: "100%", mt: "4px" }}>{m.name}</Typography>
            {m.purchaseCost > 0 && <Typography sx={{ fontSize: 12, color: "text.secondary", ...nums }}>{plain(m.purchaseCost)}</Typography>}
            {/* No rental began in these days, but it can still be out from before. */}
            {m.unitsOut > 0 && <Typography sx={{ fontSize: 12, fontWeight: 800, color: C.warn }}>{t("dashboard.simple.outNow")}</Typography>}
          </Box>
        </Tooltip>
      ))}
    </Box>
  );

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
      empty={data && count === 0 && machines.length === 0 ? { icon: <Box sx={{ color: C.in }}><Icon name="ok" size={40} /></Box>, words: t("dashboard.simple.allWorking") } : null}
      big={
        <Box sx={{ maxWidth: 960, mx: "auto" }}>
          {head}
          {tiles}
          <Box sx={{ mt: "16px" }}>
            <DataTable
              rows={machines}
              rowKey={(m) => m.equipment_id}
              fields={[
                { label: t("dashboard.simple.machine"), value: (m) => m.name },
                { label: t("dashboard.simple.serial"), value: (m) => m.serial ?? "" },
                { label: t("dashboard.simple.depot"), value: (m) => m.warehouse ?? "" },
                { label: `${t("dashboard.simple.price")} (${full(0).split(" ")[0]})`, value: (m) => m.purchaseCost, show: (m) => (m.purchaseCost ? plain(m.purchaseCost) : "–"), right: true },
                { label: t("dashboard.simple.outNow"), value: (m) => m.unitsOut, right: true },
              ]}
            />
          </Box>
        </Box>
      }
    >
      {head}
      {tiles}
    </DashCard>
  );
}
