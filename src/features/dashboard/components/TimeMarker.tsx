import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/ui/pictures";
import { useDashboardStore } from "@/stores/useDashboardStore";
import { datesOf, type Period } from "@/lib/dates";
import type { GlobalFilters } from "../types";
import { useDates } from "./useDates";
import { nums } from "./look";

/** What time a card covers: the date filter, this moment, or a window the server fixes. */
export type Covers = "filter" | "now" | "last7";

export const PERIODS: Period[] = ["month", 7, 30, 90];

/** The date button these filters stand for, or undefined for typed dates. */
export const presetOf = ({ period, startDate, endDate }: Pick<GlobalFilters, "period" | "startDate" | "endDate">): Period | undefined => {
  const same = (p: Period) => {
    const { from, to } = datesOf(p);
    return from === startDate && to === endDate;
  };
  // On the 7th "this month" and "7 days" are the same dates: the button pressed decides.
  return PERIODS.find((p) => p === period && same(p)) ?? PERIODS.find(same);
};

export function TimeMarker({ covers, wholeShop = false }: { covers: Covers; wholeShop?: boolean }) {
  const { t } = useTranslation();
  const { format } = useDates();
  const filters = useDashboardStore((s) => s.globalFilters);
  const { startDate, endDate, warehouseId } = filters;
  const preset = presetOf(filters);

  const text =
    covers === "now"
      ? t("dashboard.simple.now")
      : covers === "last7"
        ? t("dashboard.simple.lastDays", { count: 7 })
        : preset === "month"
          ? t("dashboard.simple.thisMonth")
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
