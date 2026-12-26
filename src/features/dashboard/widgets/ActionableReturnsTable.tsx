import { faded } from "@/app/tones";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Box, IconButton, Tooltip, Typography } from "@mui/material";
import { useNavigate } from "@tanstack/react-router";
import { Icon, LetterFace, MachinePicture } from "@/components/ui/pictures";
import { useReturnsDueToday } from "@/features/dashboard/hooks/useDashboardHooks";
import type { ReturnItem } from "@/features/dashboard/types";
import type { CallFilterKey } from "@/features/collections/types";
import { CallFilterChips } from "@/features/collections/components/CallFilterChips";
import { LastCallLine } from "@/features/collections/components/LastCallLine";
import { RowCallControls } from "@/features/collections/components/RowCallControls";
import { VirtualizedList } from "../components/VirtualizedList";
import { DashCard } from "../components/DashCard";
import { ListLayout, Nothing } from "../components/ListLayout";
import { SeeAll } from "../components/SeeAll";
import { StatTile } from "../components/StatTile";
import { WIDGET_META } from "../components/widgetMeta";
import { useDates } from "../components/useDates";
import { ROW, ROW_ACTIONS } from "../components/rows";
import { C, nums } from "../components/look";
import { CustomerBadge } from "@/features/customers/components/CustomerBadge";

/** The server sends at most this many, oldest first. */
const SERVER_LIMIT = 60;

const customerName = (r: ReturnItem) =>
  r.customer_type === "Business" && r.company_name ? r.company_name : `${r.first_name} ${r.last_name}`;

function LateDays({ days }: { days: number }) {
  const { t } = useTranslation();
  if (days <= 0) {
    return <Box component="span" sx={{ fontSize: 13, fontWeight: 800, color: C.warn }}>{t("dashboard.simple.today")}</Box>;
  }
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: 13, fontWeight: 800, color: C.out, ...nums }}>
      {t("dashboard.simple.daysLate", { count: days })}
      <Box component="span" aria-hidden="true" data-testid="late-dots" sx={{ display: "inline-flex", alignItems: "center", gap: "2px" }}>
        {Array.from({ length: Math.min(days, 7) }, (_, i) => (
          <Box key={i} component="span" data-dot sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: C.out }} />
        ))}
        {days > 7 && <Box component="span" sx={{ fontSize: 12 }}>7+</Box>}
      </Box>
    </Box>
  );
}

const ActionableReturnsTable: React.FC = () => {
  const { t } = useTranslation();
  const { format } = useDates();
  const navigate = useNavigate();
  const [callFilter, setCallFilter] = useState<CallFilterKey | null>(null);
  const [only, setOnly] = useState<"late" | "today" | null>(null);
  const { data, isLoading, isError, isFetching, refetch } = useReturnsDueToday(callFilter);
  const meta = WIDGET_META.returns_today;

  const items = data?.items ?? [];
  const late = data?.overdueCount ?? 0;
  const dueToday = Math.max(0, (data?.total ?? 0) - late);
  const capped = (data?.total ?? 0) >= SERVER_LIMIT;
  const isLate = (r: ReturnItem) => Number(r.days_overdue) > 0;
  const shown = items.filter((r) => !only || isLate(r) === (only === "late"));

  const row = (item: ReturnItem) => {
    const name = customerName(item);
    return (
      <Box sx={{ ...ROW, ...(isLate(item) ? { borderColor: faded(C.out, 33) } : {}) }}>
        <LetterFace name={name} seed={item.customer_id ?? name} size={40} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
            <Typography noWrap sx={{ fontWeight: 800, fontSize: 14, minWidth: 0 }}>{name}</Typography>
            <CustomerBadge customer={item.badge} placement="dashboard" small />
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0, my: "2px" }}>
            <MachinePicture name={item.equipment_name} size={24} />
            <Typography noWrap sx={{ fontSize: 13, fontWeight: 600, minWidth: 0, ...nums }}>
              {item.equipment_name} × {item.borrow_quantity}
            </Typography>
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <LateDays days={Number(item.days_overdue)} />
            <Typography component="span" sx={{ fontSize: 13, color: "text.secondary", ...nums }}>
              {t("dashboard.simple.due")} {format(item.expected_return_date, { day: "numeric", month: "short", year: "numeric" })}
            </Typography>
          </Box>
          <LastCallLine lastCall={item.last_call} />
        </Box>
        <Box sx={ROW_ACTIONS}>
          <Tooltip title={t("dashboard.simple.viewBill")}>
            <IconButton
              aria-label={t("dashboard.simple.viewBill")}
              onClick={() => navigate({ to: "/invoices", search: { mode: "manage", invoiceId: item.invoice_id } as any })}
              sx={{ border: "1px solid", borderColor: "divider", borderRadius: "8px" }}
            >
              <Icon name="list" size={18} />
            </IconButton>
          </Tooltip>
          <RowCallControls customerId={item.customer_id ?? 0} customerName={name} phone={item.phone_number} invoiceIds={[item.invoice_id]} lastCall={item.last_call} />
        </Box>
      </Box>
    );
  };

  const tile = (key: "late" | "today", count: number, colour: string, icon: React.ReactNode) => (
    <StatTile
      icon={icon}
      value={`${count}${capped && (key === "today" || dueToday === 0) ? "+" : ""}`}
      label={t(`dashboard.simple.${key}`)}
      colour={colour}
      pressed={only === key}
      onPress={() => setOnly(only === key ? null : key)}
    />
  );

  const body = (big: boolean) => (
    <ListLayout
      big={big}
      top={
        <Box sx={{ display: "flex", gap: "8px", alignItems: "stretch", flexWrap: "wrap" }}>
          <Box sx={{ display: "flex", gap: "8px", flex: 1, minWidth: 160 }}>
            {tile("late", late, C.out, <Icon name="broke" size={18} />)}
            {tile("today", dueToday, C.warn, <Icon name="clock" size={18} />)}
          </Box>
          <Box sx={{ display: "flex", alignItems: "center" }}>
            <CallFilterChips value={callFilter} onChange={setCallFilter} counts={data?.callFilterCounts ?? data?.callCounts} />
          </Box>
        </Box>
      }
      footer={
        <SeeAll onClick={() => navigate({ to: "/reports/customers/collections", search: { not_returned: "1", date_basis: "due_date" } as any })} />
      }
    >
      {shown.length === 0 ? (
        callFilter ? (
          <Nothing words={t("dashboard.simple.noneCall")} />
        ) : only ? (
          <Nothing words={t(only === "late" ? "dashboard.simple.noneLate" : "dashboard.simple.noneDueToday")} />
        ) : (
          <Nothing icon={<Icon name="ok" size={36} />} words={t("dashboard.simple.noneDue")} />
        )
      ) : big ? (
        shown.map((r) => <React.Fragment key={r.line_id}>{row(r)}</React.Fragment>)
      ) : (
        <VirtualizedList items={shown} estimatedItemHeight={140} getKey={(r) => r.line_id} renderItem={row} />
      )}
    </ListLayout>
  );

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
      big={body(true)}
    >
      {body(false)}
    </DashCard>
  );
};

export default ActionableReturnsTable;
