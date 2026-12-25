import { Box } from "@mui/material";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import { useTranslation } from "react-i18next";
import { useDates } from "./useDates";
import { C, nums } from "./look";

/** Arrow and percent, saying which day it is compared with. */
export function Change({ change }: { change: { pct: number; since: string } | null }) {
  const { t } = useTranslation();
  const { format } = useDates();
  if (!change) return null;
  const up = change.pct >= 0;
  const Arrow = up ? ArrowUpwardIcon : ArrowDownwardIcon;
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: "3px", fontSize: 13, fontWeight: 800, color: up ? C.in : C.out, whiteSpace: "nowrap", ...nums }}>
      <Arrow titleAccess={t(up ? "dashboard.simple.up" : "dashboard.simple.down")} sx={{ fontSize: 15 }} />
      {Math.abs(change.pct).toFixed(1)}%
      <Box component="span" sx={{ color: "text.secondary", fontWeight: 600 }}>{t("dashboard.simple.vs", { date: format(change.since) })}</Box>
    </Box>
  );
}
