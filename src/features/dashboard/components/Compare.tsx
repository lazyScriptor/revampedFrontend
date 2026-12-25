import { Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { plain, type Comparison } from "../lib/figures";
import { useDates } from "./useDates";
import { nums } from "./look";

/** The latest day beside the first day with money, as two plain numbers. */
export function Compare({ change, today }: { change: Comparison | null; today: string }) {
  const { t } = useTranslation();
  const { format } = useDates();
  if (!change) return null;
  return (
    <Typography data-testid="compare" sx={{ fontSize: 14, fontWeight: 700, color: "text.secondary", ...nums }}>
      {t("dashboard.simple.compare", {
        day: change.on === today ? t("dashboard.simple.today") : format(change.on),
        now: plain(change.now),
        sinceDay: format(change.since),
        then: plain(change.then),
      })}
    </Typography>
  );
}
