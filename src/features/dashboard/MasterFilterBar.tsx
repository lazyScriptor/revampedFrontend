import React, { useState } from "react";
import { Box, Button, ButtonBase, IconButton, MenuItem, Popover, Select, TextField, Tooltip, Typography } from "@mui/material";
import { Check, Refresh as RefreshIcon, StorefrontOutlined } from "@mui/icons-material";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/ui/pictures";
import { useDashboardStore } from "@/stores/useDashboardStore";
import { useWarehouseOptions } from "@/features/warehouses/hooks/useWarehouseOptions";
import { todayLocalStr, addDaysLocal } from "@/lib/dates";
import { useDashboardFreshness } from "./hooks/useDashboardFreshness";
import { PRESET_DAYS, presetOf } from "./components/TimeMarker";
import { useDates } from "./components/useDates";
import { nums } from "./components/look";

const CONTROL = { minHeight: 44, borderRadius: "10px", fontSize: 14, fontWeight: 700, whiteSpace: "nowrap", flexShrink: 0 } as const;

/** Depot, dates and refresh in one row. On a phone the row scrolls sideways. */
const MasterFilterBar: React.FC = () => {
  const { t } = useTranslation();
  const { format } = useDates();
  const globalFilters = useDashboardStore((s) => s.globalFilters);
  const updateFilter = useDashboardStore((s) => s.updateFilter);
  const queryClient = useQueryClient();
  const { data: warehouseList = [] } = useWarehouseOptions();
  const { minutesAgo, hasNewData } = useDashboardFreshness();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [customAnchorEl, setCustomAnchorEl] = useState<HTMLElement | null>(null);
  const [customStart, setCustomStart] = useState(globalFilters.startDate);
  const [customEnd, setCustomEnd] = useState(globalFilters.endDate);

  const today = todayLocalStr();
  const activePreset = presetOf(globalFilters.startDate, globalFilters.endDate);

  const handleSelectPreset = (days: number) => {
    updateFilter("startDate", addDaysLocal(today, -days));
    updateFilter("endDate", today);
  };

  const handleApplyCustom = () => {
    if (customStart && customEnd) {
      updateFilter("startDate", customStart);
      updateFilter("endDate", customEnd);
    }
    setCustomAnchorEl(null);
  };

  const freshnessLabel =
    minutesAgo === null
      ? null
      : minutesAgo < 1
        ? t("dashboard.freshness.justNow", "Updated just now")
        : t("dashboard.freshness.minutesAgo", { count: minutesAgo, defaultValue: "Updated {{count}} min ago" });
  const refreshLabel = hasNewData ? t("dashboard.freshness.newData", "New data available. Refresh") : t("dashboard.refresh", "Refresh data");

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.allSettled([
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      queryClient.invalidateQueries({ queryKey: ["warehouse-options"] }),
    ]);
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const segment = (on: boolean) => ({
    ...CONTROL,
    minHeight: 40,
    px: "12px",
    gap: "6px",
    bgcolor: on ? "secondary.main" : "transparent",
    color: on ? "secondary.contrastText" : "text.secondary",
    "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" },
    ...nums,
  });

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "nowrap", overflowX: "auto", minWidth: 0, maxWidth: "100%", p: "3px", scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
      {warehouseList.length !== 1 && (
        <Select
          value={globalFilters.warehouseId ? String(globalFilters.warehouseId) : "all"}
          onChange={(e) => updateFilter("warehouseId", e.target.value === "all" ? null : Number(e.target.value))}
          displayEmpty
          inputProps={{ "aria-label": t("dashboard.simple.depot") }}
          startAdornment={<StorefrontOutlined sx={{ fontSize: 18, mr: "6px", flexShrink: 0, color: "text.secondary" }} />}
          sx={{ ...CONTROL, height: 46, maxWidth: 220, bgcolor: "background.paper" }}
        >
          <MenuItem value="all" sx={{ minHeight: 44 }}>{t("dashboard.allWarehouses", "All Depots")}</MenuItem>
          {warehouseList.map((wh) => (
            <MenuItem key={wh.warehouse_id} value={String(wh.warehouse_id)} sx={{ minHeight: 44 }}>{wh.location_name}</MenuItem>
          ))}
        </Select>
      )}

      <Box sx={{ display: "flex", gap: "2px", p: "2px", borderRadius: "12px", bgcolor: "surface.muted", flexShrink: 0 }}>
        {PRESET_DAYS.map((days) => (
          <ButtonBase key={days} aria-pressed={activePreset === days} onClick={() => handleSelectPreset(days)} sx={segment(activePreset === days)}>
            {t("dashboard.simple.days", { count: days })}
          </ButtonBase>
        ))}
        <ButtonBase
          aria-pressed={!activePreset}
          onClick={(e) => {
            setCustomStart(globalFilters.startDate);
            setCustomEnd(globalFilters.endDate);
            setCustomAnchorEl(e.currentTarget);
          }}
          sx={segment(!activePreset)}
        >
          <Icon name="cal" size={18} />
          {activePreset ? t("dashboard.simple.ownDates") : `${format(globalFilters.startDate)} – ${format(globalFilters.endDate)}`}
        </ButtonBase>
      </Box>

      <Popover
        open={Boolean(customAnchorEl)}
        anchorEl={customAnchorEl}
        onClose={() => setCustomAnchorEl(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { p: "16px", mt: "8px", borderRadius: "12px", width: 280 } } }}
      >
        <Typography sx={{ fontSize: 15, fontWeight: 800, mb: "12px" }}>{t("dashboard.MasterFilterBar.customDateRange")}</Typography>
        <Box sx={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <TextField type="date" fullWidth label={t("dashboard.MasterFilterBar.startDate")} value={customStart} onChange={(e) => setCustomStart(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField type="date" fullWidth label={t("dashboard.MasterFilterBar.endDate")} value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
            <Button color="secondary" onClick={() => setCustomAnchorEl(null)} sx={{ minHeight: 44, textTransform: "none" }}>{t("common.cancel")}</Button>
            <Button variant="contained" disableElevation startIcon={<Check />} onClick={handleApplyCustom} sx={{ minHeight: 44, borderRadius: "10px", textTransform: "none", fontWeight: 800 }}>
              {t("common.apply")}
            </Button>
          </Box>
        </Box>
      </Popover>

      {/* How old the cached cards are (kept 30 min, see DASHBOARD_CACHE) */}
      {freshnessLabel && (
        <Typography sx={{ fontSize: 12, color: "text.secondary", whiteSpace: "nowrap", flexShrink: 0, ...nums }}>{freshnessLabel}</Typography>
      )}

      {/* A dot means something changed in the shop since the cards loaded. */}
      <Tooltip title={refreshLabel}>
        <IconButton
          onClick={handleRefresh}
          aria-label={refreshLabel}
          sx={{
            width: 44,
            height: 44,
            flexShrink: 0,
            borderRadius: "10px",
            border: "1px solid",
            borderColor: "divider",
            bgcolor: "background.paper",
            position: "relative",
            "&::after": hasNewData ? { content: '""', position: "absolute", top: 6, right: 6, width: 9, height: 9, borderRadius: "50%", bgcolor: "primary.main" } : undefined,
          }}
        >
          <RefreshIcon
            sx={{
              fontSize: 20,
              animation: isRefreshing ? "spin 0.7s linear infinite" : "none",
              "@keyframes spin": { to: { transform: "rotate(360deg)" } },
              "@media (prefers-reduced-motion: reduce)": { animation: "none" },
            }}
          />
        </IconButton>
      </Tooltip>
    </Box>
  );
};

export default MasterFilterBar;
