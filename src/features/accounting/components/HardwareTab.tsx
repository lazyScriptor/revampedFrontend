import { Box, Chip } from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import { useTranslation } from "react-i18next";
import { KpiTile } from "@/components/reports/KpiTile";
import { ResponsiveKpiStrip } from "@/components/ui/ResponsiveKpiStrip";
import { formatDisplayDate } from "@/lib/dates";
import { useAccountingFilters } from "../hooks/useAccountingFilters";
import { useHardwareAccounts, type HardwareAccounts } from "../hooks/useAccountingQueries";
import { useCurrencyFormatter } from "../utils/currency";
import AccountingFilterBar from "./AccountingFilterBar";

type Row = HardwareAccounts["rows"][number];

const NUM = { fontVariantNumeric: "tabular-nums" } as const;

/** Hardware sold on rental bills: its own money, never part of the rental numbers. Names are shown here. */
export default function HardwareTab() {
  const { t } = useTranslation();
  const { filters, updateFilter, updateMultiple, resetFilters, toQueryParams } = useAccountingFilters({ sortField: "issued_date" });
  const { format } = useCurrencyFormatter();
  const { data, isLoading } = useHardwareAccounts(toQueryParams());

  const columns: GridColDef<Row>[] = [
    { field: "issued_date", headerName: t("common.date"), width: 130, sortable: false, valueFormatter: (v: string) => formatDisplayDate(v) },
    {
      field: "invoice_id",
      headerName: t("accounting.PaymentsTab.invoiceRef"),
      width: 110,
      sortable: false,
      renderCell: (p) => <Chip label={`INV-${p.value}`} size="small" sx={{ fontWeight: 700, ...NUM }} />,
    },
    {
      field: "customer",
      headerName: t("invoices.customer"),
      width: 190,
      sortable: false,
      valueGetter: (_v, row) => {
        const c = row.Customer;
        return c ? (c.customer_type === "Business" && c.company_name) || `${c.first_name || ""} ${c.last_name || ""}`.trim() : "—";
      },
    },
    {
      field: "hardware_items",
      headerName: t("accounting.hardware.items"),
      flex: 1,
      minWidth: 240,
      sortable: false,
      renderCell: (p) => (
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, width: "100%" }}>
          {(p.row.hardware_items ?? []).map((item, i) => (
            <Box component="li" key={i} sx={{ display: "flex", justifyContent: "space-between", gap: 2, lineHeight: 1.7 }}>
              <Box component="span" sx={{ minWidth: 0, overflowWrap: "anywhere", whiteSpace: "normal" }}>{item.name}</Box>
              <Box component="span" sx={{ color: "text.secondary", ...NUM }}>{format(item.amount)}</Box>
            </Box>
          ))}
        </Box>
      ),
    },
    { field: "hardware_total", headerName: t("common.total"), width: 140, align: "right", headerAlign: "right", sortable: false, renderCell: (p) => <Box component="b" sx={NUM}>{format(p.value)}</Box> },
    {
      field: "hardware_paid",
      headerName: t("accounting.hardware.paid"),
      width: 140,
      align: "right",
      headerAlign: "right",
      sortable: false,
      renderCell: (p) => (
        <Box component="b" sx={{ color: Number(p.value) + 0.004 >= Number(p.row.hardware_total) ? "success.main" : "error.main", ...NUM }}>{format(p.value)}</Box>
      ),
    },
  ];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <AccountingFilterBar filters={filters} onUpdate={updateFilter} onUpdateMultiple={updateMultiple} onReset={resetFilters} show={{ search: true, dateRange: true, datePresets: true }} />
      {data?.summary && (
        <ResponsiveKpiStrip mobileLabel={t("accounting.hardware.title")}>
          <KpiTile label={t("accounting.hardware.sold")} value={format(data.summary.sold)} tone="info" />
          <KpiTile label={t("accounting.hardware.received")} value={format(data.summary.received)} tone="success" />
          <KpiTile label={t("accounting.hardware.toCollect")} value={format(data.summary.to_collect)} tone={data.summary.to_collect > 0 ? "error" : "default"} />
        </ResponsiveKpiStrip>
      )}
      <Box sx={{ bgcolor: "background.paper", borderRadius: 2.5, border: "1px solid", borderColor: "divider", overflow: "hidden" }}>
        <DataGrid
          rows={data?.rows ?? []}
          columns={columns}
          getRowId={(row) => row.invoice_id}
          loading={isLoading}
          rowCount={data?.totalCount ?? 0}
          paginationMode="server"
          paginationModel={{ page: filters.page - 1, pageSize: filters.pageSize }}
          onPaginationModelChange={(m) => updateMultiple({ page: m.page + 1, pageSize: m.pageSize })}
          pageSizeOptions={[10, 25, 50, 100]}
          disableRowSelectionOnClick
          disableColumnMenu
          autoHeight
          getRowHeight={() => "auto"}
          getEstimatedRowHeight={() => 56}
          localeText={{ noRowsLabel: t("accounting.hardware.empty") }}
          sx={{ border: 0, "& .MuiDataGrid-row": { minHeight: "56px !important" }, "& .MuiDataGrid-cell": { py: 1, display: "flex", alignItems: "center" } }}
        />
      </Box>
    </Box>
  );
}
