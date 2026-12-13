import { Typography, type TypographyProps } from "@mui/material";
import { useTranslation } from "react-i18next";
import { clockText, dayLengthParts, exampleMoments } from "./rentalDay";

/** "2 h", "1 h 30 min", "45 min" */
export const useDuration = () => {
  const { t } = useTranslation();
  return (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h > 0 && m > 0) return t("rentalDay.unitHM", { h, m });
    if (h > 0) return t("rentalDay.unitH", { n: h });
    return t("rentalDay.unitMin", { n: m });
  };
};

/** "1 day = 26 hours" in words, for a grace of `graceMinutes`. */
export function RentalDayHeadline({ graceMinutes, ...rest }: { graceMinutes: number } & TypographyProps) {
  const { t } = useTranslation();
  const { hours, minutes } = dayLengthParts(graceMinutes);
  const length = minutes > 0 ? t("rentalDay.lengthHM", { hours, minutes }) : t("rentalDay.lengthH", { hours });
  return (
    <Typography {...rest} sx={{ fontVariantNumeric: "tabular-nums", ...rest.sx }}>
      {t("rentalDay.oneDayIs", { length })}
    </Typography>
  );
}

/** The rule in plain words, with an example that follows the grace. */
export function RentalDayExplain({ graceMinutes, ...rest }: { graceMinutes: number } & TypographyProps) {
  const { t, i18n } = useTranslation();
  const duration = useDuration();
  const { backBy, backLate } = exampleMoments(graceMinutes);
  const dayWord = (o: 1 | 2) => (o === 1 ? t("rentalDay.dayNext") : t("rentalDay.dayAfter"));
  return (
    <>
      <Typography {...rest}>
        {graceMinutes > 0 ? t("rentalDay.graceExplain", { grace: duration(graceMinutes) }) : t("rentalDay.noGrace")}
      </Typography>
      <Typography {...rest} sx={{ fontVariantNumeric: "tabular-nums", ...rest.sx }}>
        {t("rentalDay.example", {
          out: clockText(15 * 60, i18n.language),
          day: dayWord(backBy.dayOffset),
          by: clockText(backBy.minuteOfDay, i18n.language),
          day2: dayWord(backLate.dayOffset),
          late: clockText(backLate.minuteOfDay, i18n.language),
        })}
      </Typography>
      <Typography {...rest}>{t("rentalDay.calendarNote")}</Typography>
    </>
  );
}
