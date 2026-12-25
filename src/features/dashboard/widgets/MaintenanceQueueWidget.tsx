import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Box, Typography } from "@mui/material";
import { Icon, MachinePicture } from "@/components/ui/pictures";
import { useMaintenanceQueue } from "@/features/dashboard/hooks/useDashboardHooks";
import type { MaintenanceItem } from "@/features/dashboard/types";
import { DashCard } from "../components/DashCard";
import { DataTable } from "../components/DataTable";
import { ListLayout, Nothing } from "../components/ListLayout";
import { StatTile } from "../components/StatTile";
import { WIDGET_META } from "../components/widgetMeta";
import { useDates } from "../components/useDates";
import { ROW } from "../components/rows";
import { C, nums } from "../components/look";

/** The server sends at most this many, oldest first. */
const SERVER_LIMIT = 30;

type Status = MaintenanceItem["repair_status"];

const STEPS: { status: Status; word: string; none: string; colour: string; icon: "clock" | "what" | "ok" }[] = [
  { status: "Pending Assignment", word: "dashboard.simple.waiting", none: "dashboard.simple.noneWaiting", colour: C.out, icon: "clock" },
  { status: "In Repair", word: "dashboard.simple.fixing", none: "dashboard.simple.noneFixing", colour: C.warn, icon: "what" },
  { status: "Partially Resolved", word: "dashboard.simple.partly", none: "dashboard.simple.nonePartly", colour: C.in, icon: "ok" },
];

const stepOf = (status: Status) => STEPS.find((s) => s.status === status) ?? STEPS[1];

/** The note the system writes itself on a return: shown as just the bill. Staff's words stay as written. */
const AUTO_NOTE = /^Automatically logged during return for Invoice (INV-\d+)\. Needs inspection\.$/;
const autoBill = (note: string | null | undefined) => note?.match(AUTO_NOTE)?.[1];

const technician = (i: MaintenanceItem) => (i.tech_first_name ? `${i.tech_first_name} ${i.tech_last_name ?? ""}`.trim() : "");

const MaintenanceQueueWidget: React.FC = () => {
  const { t } = useTranslation();
  const { format } = useDates();
  const { data, isLoading, isError, isFetching, refetch } = useMaintenanceQueue();
  const [only, setOnly] = useState<Status | null>(null);
  const meta = WIDGET_META.maintenance_queue;

  const items = data?.items ?? [];
  const more = items.length >= SERVER_LIMIT ? "+" : "";
  const shown = items.filter((i) => !only || i.repair_status === only);

  const lane = (
    <Box sx={{ display: "flex", alignItems: "center", gap: "4px", flexShrink: 0 }}>
      {STEPS.map((step, index) => (
        <React.Fragment key={step.status}>
          {index > 0 && (
            <Box component="span" aria-hidden="true" sx={{ color: "text.secondary", display: "flex" }}>
              <Icon name="go" size={14} />
            </Box>
          )}
          <StatTile
            icon={<Icon name={step.icon} size={18} />}
            value={`${items.filter((i) => i.repair_status === step.status).length}${more}`}
            label={t(step.word)}
            colour={step.colour}
            pressed={only === step.status}
            onPress={() => setOnly(only === step.status ? null : step.status)}
          />
        </React.Fragment>
      ))}
    </Box>
  );

  const row = (item: MaintenanceItem) => {
    const step = stepOf(item.repair_status);
    const who = technician(item);
    return (
      <Box key={item.log_id} data-testid="broken-row" sx={ROW}>
        <MachinePicture name={item.equipment_name} category={item.category_name} size={44} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography noWrap title={item.category_name} sx={{ fontWeight: 800, fontSize: 14 }}>{item.equipment_name}</Typography>
          <Typography noWrap sx={{ fontSize: 13, color: "text.secondary", ...nums }}>
            {[item.serial_number, item.category_name].filter(Boolean).join(" · ")}
          </Typography>
          <Box sx={{ display: "flex", gap: "10px", flexWrap: "wrap", fontSize: 13, fontWeight: 700, ...nums }}>
            <Box component="span" sx={{ color: step.colour }}>{t(step.word)}</Box>
            <Box component="span">{t("dashboard.MaintenanceQueueWidget.unitsPending", { count: item.pending_quantity })}</Box>
            <Box component="span" sx={{ color: who ? "text.primary" : "text.secondary" }}>{who || t("dashboard.simple.nobody")}</Box>
            <Box component="span" sx={{ color: "text.secondary" }}>{t("dashboard.simple.since", { date: format(item.reported_date) })}</Box>
          </Box>
          {autoBill(item.defect_description) ? (
            <Box sx={{ display: "flex", alignItems: "center", gap: "4px", fontSize: 13, color: "text.secondary", ...nums }}>
              <Icon name="list" size={14} />
              {autoBill(item.defect_description)}
            </Box>
          ) : item.defect_description ? (
            <Typography title={item.defect_description} sx={{ fontSize: 13, color: "text.secondary", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              {item.defect_description}
            </Typography>
          ) : null}
        </Box>
      </Box>
    );
  };

  return (
    <DashCard
      icon={meta.icon}
      title={t(meta.title)}
      covers="now"
      skeleton="list"
      loading={isLoading}
      error={isError && !data}
      onRetry={() => refetch()}
      busy={isFetching}
      empty={data && items.length === 0 ? { icon: <Box sx={{ color: C.in }}><Icon name="ok" size={40} /></Box>, words: t("dashboard.simple.noneBroken") } : null}
      big={
        <Box sx={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {lane}
          <DataTable
            rows={shown}
            rowKey={(i) => i.log_id}
            fields={[
              { label: t("dashboard.simple.machine"), value: (i) => i.equipment_name },
              { label: t("dashboard.simple.serial"), value: (i) => i.serial_number ?? "" },
              { label: t("dashboard.simple.kind"), value: (i) => i.category_name ?? "" },
              { label: t("dashboard.simple.step"), value: (i) => t(stepOf(i.repair_status).word) },
              { label: t("dashboard.simple.brokenUnits"), value: (i) => Number(i.defective_quantity), right: true },
              { label: t("dashboard.simple.waiting"), value: (i) => Number(i.pending_quantity), right: true },
              { label: t("dashboard.simple.fixedUnits"), value: (i) => Number(i.repaired_quantity), right: true },
              { label: t("dashboard.simple.who"), value: (i) => technician(i) || t("dashboard.simple.nobody") },
              { label: t("dashboard.simple.date"), value: (i) => String(i.reported_date).slice(0, 10), show: (i) => format(i.reported_date) },
              { label: t("dashboard.simple.note"), value: (i) => i.defect_description ?? "" },
            ]}
          />
        </Box>
      }
    >
      <ListLayout big={false} top={lane}>
        {shown.length === 0 && only ? <Nothing words={t(stepOf(only).none)} /> : shown.map(row)}
      </ListLayout>
    </DashCard>
  );
};

export default MaintenanceQueueWidget;
