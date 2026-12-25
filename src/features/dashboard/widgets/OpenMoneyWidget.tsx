import React, { useMemo, useState } from "react";
import { Box, Typography } from "@mui/material";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/ui/pictures";
import { useDashboardMoney } from "@/features/accounting/utils/currency";
import { useOpenInvoices } from "@/features/dashboard/hooks/useDashboardHooks";
import type { OpenInvoiceAgeDays, OpenInvoiceRow } from "@/features/dashboard/types";
import type { CallFilterKey } from "@/features/collections/types";
import { CallFilterChips } from "@/features/collections/components/CallFilterChips";
import { suggestedTemplateForOpenInvoice } from "@/features/whatsapp/lib/whatsapp";
import { VirtualizedList } from "../components/VirtualizedList";
import { DashCard } from "../components/DashCard";
import { ListLayout, Nothing } from "../components/ListLayout";
import { SeeAll } from "../components/SeeAll";
import { WIDGET_META } from "../components/widgetMeta";
import { C, nums } from "../components/look";
import { AgeFilterChips } from "./openInvoices/AgeFilterChips";
import { AgingBar } from "./openInvoices/AgingBar";
import { OpenInvoiceRowItem } from "./openInvoices/OpenInvoiceRow";
import { OpenInvoiceQuickModal } from "./openInvoices/OpenInvoiceQuickModal";

const OpenMoneyWidget: React.FC = () => {
  const { t } = useTranslation();
  const money = useDashboardMoney();
  const navigate = useNavigate();
  const [olderThanDays, setOlderThanDays] = useState<OpenInvoiceAgeDays>(7);
  const [callFilter, setCallFilter] = useState<CallFilterKey | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<OpenInvoiceRow | null>(null);
  const meta = WIDGET_META.open_money;

  const { data, isLoading, isError, isFetching, refetch } = useOpenInvoices("money", olderThanDays, false, callFilter);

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

  const summary = data?.summary.money;
  const over = olderThanDays ? t(`dashboard.simple.over${olderThanDays}`) : "";
  const rows = data?.rows ?? [];
  const row = (r: OpenInvoiceRow) => <OpenInvoiceRowItem row={r} view="money" onRowClick={() => setSelectedInvoice(r)} />;

  const body = (big: boolean) => (
    <ListLayout
      big={big}
      top={
        <>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 24, fontWeight: 800, color: C.out, lineHeight: 1.15, whiteSpace: "nowrap", ...nums }}>
                {summary && money.full(summary.owed)}
              </Typography>
              {summary && over && <Typography sx={{ fontSize: 13, fontWeight: 800 }}>{over}</Typography>}
              {summary && (
                <Box sx={{ display: "flex", gap: "8px", flexWrap: "wrap", fontSize: 13, fontWeight: 700, ...nums }}>
                  <Box component="span" sx={{ color: "text.secondary" }}>{t("dashboard.simple.bills", { count: summary.count })}</Box>
                  {summary.owedWithItemsOut > 0 && (
                    <Box component="span" sx={{ color: C.warn }}>
                      {t("dashboard.openInvoices.withItemsOutAmount", { amount: money.full(summary.owedWithItemsOut) })}
                    </Box>
                  )}
                </Box>
              )}
            </Box>
            <CallFilterChips value={callFilter} onChange={setCallFilter} counts={data?.callFilterCounts ?? data?.callCounts} />
          </Box>
          {data && <AgingBar buckets={data.buckets} activeAgeFilter={olderThanDays} onSelectBucket={setOlderThanDays} />}
          <AgeFilterChips value={olderThanDays} onChange={setOlderThanDays} />
        </>
      }
      footer={
        <SeeAll
          shown={rows.length}
          total={data?.totalCount}
          onClick={() => navigate({ to: "/reports/customers/collections", search: { owes_money: "1" } as any })}
        />
      }
    >
      {rows.length === 0 ? (
        data &&
        (callFilter ? (
          <Nothing words={t("dashboard.simple.noneCall")} />
        ) : over ? (
          <Nothing words={t("dashboard.simple.noneOver", { over })} />
        ) : (
          <Nothing icon={<Icon name="ok" size={36} />} words={t("dashboard.simple.nothingOwed")} />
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
        hint={t("dashboard.openInvoices.moneyTooltip")}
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

export default OpenMoneyWidget;
