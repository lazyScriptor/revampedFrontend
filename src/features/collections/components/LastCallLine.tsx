import React from "react";
import { Box, Typography } from "@mui/material";
import dayjs from "dayjs";
import { Icon, type IconName } from "@/components/ui/pictures";
import { useDates } from "@/features/dashboard/components/useDates";
import { useTranslation } from "react-i18next";
import type { LastCallSummary } from "../types";
import { dashboardTones } from "@/features/dashboard/_tokens";

interface LastCallLineProps {
  lastCall?: LastCallSummary | null;
  onOpenCallCard?: () => void;
}

function formatOrdinal(n: number): string {
  if (n % 100 >= 11 && n % 100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export const LastCallLine: React.FC<LastCallLineProps> = ({ lastCall, onOpenCallCard }) => {
  const { t, i18n } = useTranslation();
  const { format } = useDates();
  const day = (value: string, options?: Intl.DateTimeFormatOptions) => format(dayjs(value).format("YYYY-MM-DD"), options);
  const relative = (iso?: string | null) => {
    if (!iso) return "";
    const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
    if (minutes < 1) return t("collections.callLine.justNow");
    if (minutes < 60) return t("collections.callLine.minAgo", { count: minutes });
    if (minutes < 24 * 60) return t("collections.callLine.hoursAgo", { count: Math.floor(minutes / 60) });
    return day(iso);
  };
  const picture = (name: IconName) => (
    <Box component="span" aria-hidden="true" sx={{ display: "inline-flex", verticalAlign: "text-bottom", mr: "4px" }}>
      <Icon name={name} size={13} />
    </Box>
  );

  if (!lastCall || (!lastCall.started_at && !lastCall.outcome && !lastCall.needs_note && !lastCall.promise_status)) {
    return (
      <Typography
        variant="caption"
        sx={{
          color: "text.secondary",
          fontSize: "0.7rem",
          fontWeight: 500,
          display: "inline-flex",
          alignItems: "center",
          gap: 0.5,
        }}
      >
        {picture("tel")}
        {t("collections.callLine.notCalledYet", "Not called yet")}
      </Typography>
    );
  }

  if (lastCall.needs_note) {
    return (
      <Box
        component={onOpenCallCard ? "button" : "span"}
        type={onOpenCallCard ? "button" : undefined}
        onClick={(e: React.MouseEvent) => {
          if (onOpenCallCard) {
            e.stopPropagation();
            onOpenCallCard();
          }
        }}
        sx={{
          border: 0,
          background: "transparent",
          p: 0,
          cursor: onOpenCallCard ? "pointer" : "default",
          textAlign: "left",
          display: "inline-flex",
          alignItems: "center",
          gap: 0.5,
        }}
      >
        <Typography
          variant="caption"
          sx={{
            color: dashboardTones.warning.strong,
            fontSize: "0.7rem",
            fontWeight: 800,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {picture("tel")}
          {t("collections.callLine.needsNote", "Call needs a note")}
        </Typography>
      </Box>
    );
  }

  if (lastCall.promise_status === "missed") {
    const amountText = lastCall.promise_amount
      ? `Rs ${Number(lastCall.promise_amount).toLocaleString("en-US")}`
      : "";
    const dateText = lastCall.promise_date ? day(lastCall.promise_date) : "";
    return (
      <Typography
        variant="caption"
        sx={{
          color: dashboardTones.danger.strong,
          fontSize: "0.7rem",
          fontWeight: 800,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {picture("broke")}
        {t("collections.callLine.promiseMissed", {
          amount: amountText,
          date: dateText,
          defaultValue: `Promise missed (${amountText} due ${dateText})`,
        })}
      </Typography>
    );
  }

  if (lastCall.promise_status === "waiting" && lastCall.promise_amount && lastCall.promise_date) {
    const amountText = `Rs ${Number(lastCall.promise_amount).toLocaleString("en-US")}`;
    const dateText = day(lastCall.promise_date, { weekday: "short", day: "numeric", month: "short" });
    return (
      <Typography
        variant="caption"
        sx={{
          color: dashboardTones.accent.strong,
          fontSize: "0.7rem",
          fontWeight: 800,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {picture("cash")}
        {t("collections.callLine.promised", {
          amount: amountText,
          date: dateText,
          defaultValue: `Promised ${amountText} by ${dateText}`,
        })}
      </Typography>
    );
  }

  const rel = relative(lastCall.started_at);

  if (lastCall.outcome === "no_answer" || lastCall.outcome === "unreachable") {
    const triesText =
      lastCall.tries_today && lastCall.tries_today > 1
        ? ` · ${t("collections.callLine.tryToday", { nth: i18n.language?.startsWith("si") ? lastCall.tries_today : formatOrdinal(lastCall.tries_today) })}`
        : "";
    const label =
      lastCall.outcome === "unreachable"
        ? t("collections.callLine.unreachable", "Off / wrong number")
        : t("collections.callLine.noAnswer", "No answer");
    return (
      <Typography
        variant="caption"
        sx={{
          color: dashboardTones.danger.strong,
          fontSize: "0.7rem",
          fontWeight: 600,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {picture("x")}
        {label}
        {rel ? ` · ${rel}` : ""}
        {triesText}
      </Typography>
    );
  }

  if (lastCall.staff_name && lastCall.started_at) {
    const diffMin = Math.round((Date.now() - new Date(lastCall.started_at).getTime()) / 60_000);
    if (diffMin <= 120) {
      return (
        <Typography
          variant="caption"
          sx={{
            color: "text.secondary",
            fontSize: "0.7rem",
            fontWeight: 600,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {picture("who")}
          {t("collections.callLine.calledByStaff", {
            staff: lastCall.staff_name,
            ago: rel,
            defaultValue: `Called by ${lastCall.staff_name} ${rel}`,
          })}
        </Typography>
      );
    }
  }

  const timeText = lastCall.started_at
    ? dayjs(lastCall.started_at).isSame(dayjs(), "day")
      ? t("collections.callLine.todayAt", { time: dayjs(lastCall.started_at).format("HH:mm") })
      : `${day(lastCall.started_at)} ${dayjs(lastCall.started_at).format("HH:mm")}`
    : "";
  const resultText = lastCall.result_label || lastCall.result || "";

  return (
    <Typography
      variant="caption"
      sx={{
        color: dashboardTones.accent.strong,
        fontSize: "0.7rem",
        fontWeight: 600,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {picture("ok")}
      {t("collections.callLine.answered", "Answered")}
      {timeText ? ` · ${timeText}` : ""}
      {resultText ? ` · ${resultText}` : ""}
    </Typography>
  );
};
