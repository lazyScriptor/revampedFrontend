import { useState } from "react";
import { Box, ButtonBase, IconButton, Typography } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { useTranslation } from "react-i18next";
import { useDashboardMoney } from "@/features/accounting/utils/currency";
import { monthWeeks, type Day } from "../lib/figures";
import { useDates } from "./useDates";
import { Tip } from "./Tip";
import { C, nums } from "./look";

const SHADES = [0.2, 0.42, 0.68, 1];

/** A real month, Monday first. Darker = more money. Days the server says nothing about stay blank. */
export function MonthCalendar({ days, today }: { days: Day[]; today: string }) {
  const { t } = useTranslation();
  const { format } = useDates();
  const { full } = useDashboardMoney();
  const theme = useTheme();
  const months = [...new Set(days.map((d) => d.date.slice(0, 7)))];
  const [picked, setPicked] = useState<string | null>(null);
  const thisMonth = today.slice(0, 7);
  const month = picked && months.includes(picked) ? picked : months.includes(thisMonth) || !months.length ? thisMonth : months[months.length - 1];
  const at = months.indexOf(month);
  const byDate = new Map(days.map((d) => [d.date, d.value]));
  const max = Math.max(1, ...days.map((d) => d.value));

  const step = (to: number, label: string, icon: React.ReactNode) => (
    <IconButton onClick={() => setPicked(months[to])} disabled={!months[to]} aria-label={label} sx={{ width: 36, height: 32 }}>
      {icon}
    </IconButton>
  );

  return (
    <Box data-testid="month-calendar" sx={{ width: "100%", maxWidth: 420, mx: "auto" }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {step(at - 1, t("dashboard.simple.prevMonth"), <ChevronLeftIcon />)}
        <Typography sx={{ fontWeight: 800, fontSize: 14 }}>{format(`${month}-01`, { month: "long", year: "numeric" })}</Typography>
        {step(at + 1, t("dashboard.simple.nextMonth"), <ChevronRightIcon />)}
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "2px" }}>
        {/* 1 January 2024 was a Monday. */}
        {Array.from({ length: 7 }, (_, i) => (
          <Box key={i} aria-hidden="true" sx={{ textAlign: "center", fontSize: 12, color: "text.secondary" }}>
            {format(`2024-01-0${i + 1}`, { weekday: "narrow" })}
          </Box>
        ))}
        {monthWeeks(month).flat().map((date, i) => {
          if (!date) return <Box key={i} />;
          const value = byDate.get(date);
          const number = Number(date.slice(8));
          if (value === undefined) {
            return (
              <Box key={date} sx={{ minHeight: 24, display: "grid", placeItems: "center", fontSize: 12, color: C.grey, ...nums }}>{number}</Box>
            );
          }
          const level = value > 0 ? Math.min(4, Math.ceil((value / max) * 4)) : 0;
          const tip = `${format(date)}: ${full(value)}`;
          return (
            <Tip key={date} title={tip}>
              <ButtonBase
                aria-label={tip}
                data-testid={`cal-${date}`}
                data-level={value < 0 ? -1 : level}
                sx={{
                  minHeight: 24,
                  borderRadius: "6px",
                  fontSize: 12,
                  fontWeight: 800,
                  border: "2px solid",
                  borderColor: date === today ? "text.primary" : value < 0 ? C.out : "transparent",
                  bgcolor: level ? alpha(theme.palette.primary.main, SHADES[level - 1]) : C.soft,
                  color: level === 4 ? "primary.contrastText" : value < 0 ? C.out : "text.primary",
                  "&.Mui-focusVisible": { borderColor: "text.primary" },
                  ...nums,
                }}
              >
                {number}
              </ButtonBase>
            </Tip>
          );
        })}
      </Box>
    </Box>
  );
}
