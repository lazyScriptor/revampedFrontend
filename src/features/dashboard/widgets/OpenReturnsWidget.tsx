import React, { useMemo, useState } from "react";
import { Box, Typography } from "@mui/material";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/ui/pictures";
import { useOpenInvoices } from "@/features/dashboard/hooks/useDashboardHooks";
import type { OpenInvoiceAgeDays, OpenInvoiceRow } from "@/features/dashboard/types";
import type { CallFilterKey } from "@/features/collections/types";
import { CallFilterChips } from "@/features/collections/components/CallFilterChips";
import { suggestedTemplateForOpenInvoice } from "@/features/whatsapp/lib/whatsapp";
import { VirtualizedList } from "../components/VirtualizedList";
import { DashCard } from "../components/DashCard";
import { ListLayout, Nothing } from "../components/ListLayout";
import { SeeAll } from "../components/SeeAll";
import { plain } from "../lib/figures";
import { WIDGET_META } from "../components/widgetMeta";
import { C, nums } from "../components/look";
import { AgeFilterChips } from "./openInvoices/AgeFilterChips";
import { OpenInvoiceRowItem } from "./openInvoices/OpenInvoiceRow";
import { OpenInvoiceQuickModal } from "./openInvoices/OpenInvoiceQuickModal";

const OpenReturnsWidget: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [olderThanDays, setOlderThanDays] = useState<OpenInvoiceAgeDays>(7);
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [callFilter, setCallFilter] = useState<CallFilterKey | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<OpenInvoiceRow | null>(null);
  const meta = WIDGET_META.open_returns;

  const { data, isLoading, isError, isFetching, refetch } = useOpenInvoices("returns", olderThanDays, onlyOverdue, callFilter);

  const selectedTemplate = useMemo(
    () =>
      selectedInvoice
        ? suggestedTemplateForOpenInvoice({
            hasItemsOut: selectedInvoice.has_items_out,
            daysOverdue: selectedInvoice.days_overdue,
            isUnpaid: selectedInvoice.is_unpaid,
          })
        : undefined,
    [selectedInvoice],
  );

  const summary = data?.summary.returns;
  const over = olderThanDays ? t(`dashboard.simple.over${olderThanDays}`) : "";
  // What the headline number counts, so a filtered nought never reads as "none at all".
  const counted = onlyOverdue
    ? over
      ? t("dashboard.simple.lateOver", { over })
      : t("dashboard.simple.late")
    : over || t("dashboard.simple.machinesOut");
  const rows = data?.rows ?? [];
  const row = (r: OpenInvoiceRow) => <OpenInvoiceRowItem row={r} view="returns" onRowClick={() => setSelectedInvoice(r)} />;

  const body = (big: boolean) => (
    <ListLayout
      big={big}
      top={
        <>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
            <Box sx={{ minWidth: 0 }}>
              {summary && (
                <>
                  <Box sx={{ display: "flex", alignItems: "baseline", gap: "6px", whiteSpace: "nowrap" }}>
                    <Typography component="span" sx={{ fontSize: 28, fontWeight: 800, color: C.warn, lineHeight: 1.1, ...nums }}>
                      {plain(summary.unitsOut)}
                    </Typography>
                    <Typography component="span" sx={{ fontSize: 13, fontWeight: 700 }}>{counted}</Typography>
                  </Box>
                  <Box sx={{ display: "flex", gap: "8px", flexWrap: "wrap", fontSize: 13, fontWeight: 700, ...nums }}>
                    <Box component="span" sx={{ color: "text.secondary" }}>{t("dashboard.simple.bills", { count: summary.count })}</Box>
                    {summary.overdueCount > 0 && (
                      <Box component="span" sx={{ color: C.out }}>{t("dashboard.simple.lateBills", { count: summary.overdueCount })}</Box>
                    )}
                  </Box>
                </>
              )}
            </Box>
            <CallFilterChips value={callFilter} onChange={setCallFilter} counts={data?.callFilterCounts ?? data?.callCounts} />
          </Box>
          <AgeFilterChips value={olderThanDays} onChange={setOlderThanDays} showOnlyOverdueToggle onlyOverdue={onlyOverdue} onOnlyOverdueChange={setOnlyOverdue} />
        </>
      }
      footer={
        <SeeAll
          shown={rows.length}
          total={data?.totalCount}
          onClick={() => navigate({ to: "/reports/customers/collections", search: { not_returned: "1" } as any })}
        />
      }
    >
      {rows.length === 0 ? (
        data &&
        (callFilter ? (
          <Nothing words={t("dashboard.simple.noneCall")} />
        ) : over ? (
          <Nothing words={t(onlyOverdue ? "dashboard.simple.noneLateOver" : "dashboard.simple.noneOver", { over })} />
        ) : onlyOverdue ? (
          <Nothing words={t("dashboard.simple.noneLate")} />
        ) : (
          <Nothing icon={<Icon name="ok" size={36} />} words={t("dashboard.simple.allBack")} />
        ))
      ) : big ? (
        rows.map((r) => <React.Fragment key={r.invoice_id}>{row(r)}</React.Fragment>)
      ) : (
        <VirtualizedList items={rows} estimatedItemHeight={132} getKey={(r) => r.invoice_id} renderItem={row} />
      )}
    </ListLayout>
  );

  return (
    <>
      <DashCard
        icon={meta.icon}
        title={t(meta.title)}
        hint={t("dashboard.openInvoices.returnsTooltip")}
        covers="now"
        skeleton="list"
        loading={isLoading && !data}
        error={isError}
        onRetry={() => refetch()}
        busy={isFetching}
        big={body(true)}
      >
        {body(false)}
      </DashCard>
      <OpenInvoiceQuickModal invoiceId={selectedInvoice?.invoice_id ?? null} whatsAppTemplate={selectedTemplate} onClose={() => setSelectedInvoice(null)} />
    </>
  );
};

export default OpenReturnsWidget;
