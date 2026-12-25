import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/ui/pictures";
import { useDashboardStore } from "@/stores/useDashboardStore";
import { addDaysLocal, todayLocalStr } from "@/lib/dates";
import { useDates } from "./useDates";
import { nums } from "./look";

/** What time a card covers: the date filter, this moment, or a window the server fixes. */
export type Covers = "filter" | "now" | "last30" | "last7";

export const PRESET_DAYS = [7, 30, 90] as const;

export const presetOf = (startDate: string, endDate: string) => {
  const today = todayLocalStr();
  return PRESET_DAYS.find((d) => endDate === today && startDate === addDaysLocal(today, -d));
};

export function TimeMarker({ covers, wholeShop = false }: { covers: Covers; wholeShop?: boolean }) {
  const { t } = useTranslation();
  const { format } = useDates();
  const { startDate, endDate, warehouseId } = useDashboardStore((s) => s.globalFilters);
  const preset = presetOf(startDate, endDate);

  const text =
    covers === "now"
      ? t("dashboard.simple.now")
      : covers === "last30"
        ? t("dashboard.simple.lastDays", { count: 30 })
        : covers === "last7"
          ? t("dashboard.simple.lastDays", { count: 7 })
          : preset
            ? t("dashboard.simple.days", { count: preset })
            : `${format(startDate)} – ${format(endDate)}`;

  return (
    <Box
      component="span"
      data-testid="time-marker"
      sx={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: 12, fontWeight: 700, color: "text.secondary", whiteSpace: "nowrap", ...nums }}
    >
      {covers === "now" ? (
        <Box component="span" aria-hidden="true" sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "text.primary" }} />
      ) : (
        <Icon name="cal" size={14} />
      )}
      {text}
      {wholeShop && warehouseId ? ` · ${t("dashboard.simple.wholeShop")}` : ""}
    </Box>
  );
}
