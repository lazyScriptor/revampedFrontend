import { useTranslation } from "react-i18next";
import { localDate } from "../lib/figures";

/** Dates in the language on screen: "3 Dec" or "දෙසැ 3". */
export function useDates() {
  const { i18n } = useTranslation();
  const locale = i18n.language?.startsWith("si") ? "si-LK" : "en-GB";
  const format = (ymd: string | null | undefined, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) =>
    ymd ? new Intl.DateTimeFormat(locale, options).format(localDate(ymd)) : "";
  return { locale, format };
}
