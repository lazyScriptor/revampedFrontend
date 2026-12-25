/** "25 Dec 2026, 8:30 am" for a moment, "25 Dec 2026" for a bare date, "" when unknown. */
export const formatWhen = (value: unknown, language: string | undefined): string => {
  if (!value) return "";
  const s = String(value);
  const locale = language?.startsWith("si") ? "si-LK" : "en-GB";
  const date: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };
  const bare = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (bare) {
    return new Intl.DateTimeFormat(locale, date).format(new Date(Number(bare[1]), Number(bare[2]) - 1, Number(bare[3]), 12));
  }
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(locale, { ...date, hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Colombo" }).format(d);
};
