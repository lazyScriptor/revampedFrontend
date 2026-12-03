import { Box, Button, CircularProgress, MenuItem, Skeleton, TextField, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { tk } from "@/i18n/marker";
import type { OpenBill, OpenBillsDatePreset, OpenBillsFilter, OpenBillsSort, OverviewMachine } from "../types";
import { BillPaper } from "./paper/BillPaper";
import { Desk, Dock, DockFigure, Quiet, paperFromOpenBill } from "./parts";
import { NUM, billNo, fmtLkr, machineName } from "../lib/format";

export interface SettledOpenBill {
  invoice_id: number;
  id_card_held: boolean;
}

interface SettlementBillsStepProps {
  bills: OpenBill[];
  total: number;
  isLoading: boolean;
  isFetchingMore: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  pickedIds: number[];
  onTogglePick: (invoiceId: number) => void;
  onClearPicks: () => void;
  filter: OpenBillsFilter;
  onFilterChange: (f: OpenBillsFilter) => void;
  sort: OpenBillsSort;
  onSortChange: (s: OpenBillsSort) => void;
  datePreset: OpenBillsDatePreset;
  onDatePresetChange: (d: OpenBillsDatePreset) => void;
  customFrom: string;
  customTo: string;
  onCustomDateChange: (from: string, to: string) => void;
  machines: OverviewMachine[];
  equipmentFilterId: number | null;
  onEquipmentFilterChange: (id: number | null) => void;
  onOpenBillDetail: (invoiceId: number) => void;
  /** Bills used when nothing is ticked (they owe money or have machines out). */
  scopeCount: number;
  scopeOwed: number;
  settledOpenBills: SettledOpenBill[];
  onCloseSettledBill: (bill: SettledOpenBill) => void;
  closingBill: boolean;
  notice?: string | null;
  onNext: () => void;
  nextLabel: string;
  nextDisabled?: boolean;
}

const FILTERS: Array<[OpenBillsFilter, string]> = [
  ["payment_due", tk("settlement.filters.payment_due")],
  ["machines_out", tk("settlement.filters.machines_out")],
  ["all_back", tk("settlement.filters.all_back")],
  ["all", tk("settlement.filters.all")],
  ["completed", tk("settlement.filters.completed")],
];
const SORTS: Array<[OpenBillsSort, string]> = [
  ["oldest", tk("settlement.sort.oldest")],
  ["newest", tk("settlement.sort.newest")],
  ["biggest_balance", tk("settlement.sort.biggest_balance")],
];
const DATES: Array<[OpenBillsDatePreset, string]> = [
  ["all", tk("settlement.datePreset.all")],
  ["this_month", tk("settlement.datePreset.this_month")],
  ["last_3_months", tk("settlement.datePreset.last_3_months")],
  ["this_year", tk("settlement.datePreset.this_year")],
  ["custom", tk("settlement.datePreset.custom")],
];

export function SettlementBillsStep(p: SettlementBillsStepProps) {
  const { t, i18n } = useTranslation();
  const viewOnly = p.filter === "completed";
  const pickedSet = new Set(p.pickedIds);
  const pickedOwed = p.bills.filter((b) => pickedSet.has(b.invoice_id)).reduce((s, b) => s + b.balance, 0);

  const select = (label: string, value: string, onChange: (v: string) => void, options: Array<[string, string]>, testId: string) => (
    <TextField
      select
      size="small"
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      slotProps={{ htmlInput: { "data-testid": testId } }}
      sx={{ minWidth: 150, "& .MuiInputBase-root": { fontSize: 14 } }}
    >
      {options.map(([v, l]) => (
        <MenuItem key={v} value={v}>
          {l}
        </MenuItem>
      ))}
    </TextField>
  );

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75, flex: 1, minHeight: 0 }}>
      <Box sx={{ display: "flex", gap: 1.25, flexWrap: { xs: "nowrap", sm: "wrap" }, overflowX: { xs: "auto", sm: "visible" }, pt: 0.75, pb: 0.25 }}>
        {select(t("settlement.bills.show"), p.filter, (v) => p.onFilterChange(v as OpenBillsFilter), FILTERS.map(([v, k]) => [v, t(k)]), "settlement-filter")}
        {select(t("settlement.bills.sortBy"), p.sort, (v) => p.onSortChange(v as OpenBillsSort), SORTS.map(([v, k]) => [v, t(k)]), "settlement-sort")}
        {select(t("settlement.bills.dates"), p.datePreset, (v) => p.onDatePresetChange(v as OpenBillsDatePreset), DATES.map(([v, k]) => [v, t(k)]), "settlement-dates")}
        {p.datePreset === "custom" && (
          <>
            <TextField size="small" type="date" label={t("settlement.bills.from")} value={p.customFrom} onChange={(e) => p.onCustomDateChange(e.target.value, p.customTo)} slotProps={{ inputLabel: { shrink: true } }} />
            <TextField size="small" type="date" label={t("settlement.bills.to")} value={p.customTo} onChange={(e) => p.onCustomDateChange(p.customFrom, e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          </>
        )}
        {p.machines.length > 1 &&
          select(
            t("settlement.bills.machine"),
            String(p.equipmentFilterId ?? ""),
            (v) => p.onEquipmentFilterChange(v ? Number(v) : null),
            [["", t("settlement.bills.anyMachine")], ...p.machines.map((m): [string, string] => [String(m.equipment_id), machineName(m, i18n.language)])],
            "settlement-machine-filter",
          )}
      </Box>

      <Typography data-testid="settlement-scope-words" sx={{ fontSize: 14, color: "text.secondary", lineHeight: 1.5 }}>
        {viewOnly
          ? t("settlement.bills.completedViewOnly")
          : p.pickedIds.length > 0
            ? t("settlement.bills.ticked", { count: p.pickedIds.length })
            : t("settlement.bills.nothingTicked", { count: p.scopeCount })}
        {p.pickedIds.length > 0 && !viewOnly && (
          <Quiet onClick={p.onClearPicks} sx={{ ml: 1, py: 0 }} testId="settlement-clear-picks">
            {t("settlement.bills.untickAll")}
          </Quiet>
        )}
      </Typography>
      {p.notice && (
        <Typography role="status" sx={{ fontSize: 14, color: "warning.dark" }}>
          {p.notice}
        </Typography>
      )}

      {p.isLoading ? (
        <Desk>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="rectangular" height={300} sx={{ borderRadius: "3px" }} />
          ))}
        </Desk>
      ) : p.bills.length === 0 ? (
        <Desk sx={{ gridTemplateColumns: "1fr" }}>
          <Typography sx={{ color: "text.secondary", textAlign: "center", py: 4 }}>{t("settlement.bills.none")}</Typography>
        </Desk>
      ) : (
        <Desk testId="settlement-bills-desk">
          {p.bills.map((b) => (
            <BillPaper
              key={b.invoice_id}
              mode="bills"
              model={paperFromOpenBill(b, i18n.language)}
              selectable={!viewOnly}
              ticked={pickedSet.has(b.invoice_id)}
              onToggle={() => p.onTogglePick(b.invoice_id)}
              onView={() => p.onOpenBillDetail(b.invoice_id)}
            />
          ))}
        </Desk>
      )}

      {p.hasMore && (
        <Box sx={{ display: "flex", justifyContent: "center" }}>
          <Button variant="outlined" onClick={p.onLoadMore} disabled={p.isFetchingMore} data-testid="settlement-load-more">
            {p.isFetchingMore ? <CircularProgress size={18} /> : t("settlement.bills.loadMore", { shown: p.bills.length, total: p.total })}
          </Button>
        </Box>
      )}

      {p.settledOpenBills.length > 0 && (
        <Box sx={{ display: "grid", gap: 0.25 }}>
          {p.settledOpenBills.map((b) => (
            <Typography key={b.invoice_id} data-testid={`settled-bill-${b.invoice_id}`} sx={{ fontSize: 14, color: "text.secondary", ...NUM }}>
              {t("settlement.bills.paidAndReturned", { bill: billNo(b.invoice_id) })}{" "}
              <Quiet onClick={() => p.onCloseSettledBill(b)} disabled={p.closingBill} sx={{ py: 0 }}>
                {t("settlement.bills.closeBill")}
              </Quiet>
            </Typography>
          ))}
        </Box>
      )}

      <Dock
        actions={
          <Button variant="contained" onClick={p.onNext} disabled={p.nextDisabled} data-testid="settlement-bills-next" sx={{ px: 2.75, py: 1.25 }}>
            {p.nextLabel}
          </Button>
        }
      >
        <DockFigure
          label={p.pickedIds.length > 0 ? t("settlement.dock.tickedOwe") : t("settlement.dock.allOwe")}
          value={fmtLkr(p.pickedIds.length > 0 ? pickedOwed : p.scopeOwed)}
        />
      </Dock>
    </Box>
  );
}
