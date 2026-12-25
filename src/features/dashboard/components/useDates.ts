import { useTranslation } from "react-i18next";
import { localDate } from "../lib/figures";

/**
 * Dates in the language on screen: "3 Dec" or "දෙසැ 3". The names come from the
 * locale files, because many browsers have no Sinhala dates of their own.
 */
export function useDates() {
  const { t } = useTranslation();
  const name = (list: string, index: number) => t(`dashboard.simple.${list}`).split(",")[index] ?? "";
  const format = (ymd: string | null | undefined, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) => {
    if (!ymd) return "";
    const date = localDate(ymd);
    const weekday = date.getDay();
    if (options.weekday && !options.day) return name(options.weekday === "long" ? "daysLong" : options.weekday === "narrow" ? "daysNarrow" : "daysShort", weekday);
    const shape = `date${options.weekday ? "W" : ""}${options.day ? "D" : ""}M${options.year ? "Y" : ""}`;
    return t(`dashboard.simple.${shape}`, {
      weekday: name(options.weekday === "long" ? "daysLong" : "daysShort", weekday),
      day: date.getDate(),
      month: name(options.month === "long" ? "monthsLong" : "monthsShort", date.getMonth()),
      year: date.getFullYear(),
    });
  };
  return { format };
}
