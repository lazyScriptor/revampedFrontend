import type { BillLanguage } from "../billPrint/settings";

// Dates as a person says them ("Tue 27 Oct"), in shop time, in the bill's own language.

const DAYS = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  si: ["ඉරිදා", "සඳුදා", "අඟහ.", "බදාදා", "බ්‍රහස්.", "සිකු.", "සෙන."],
};
const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  si: ["ජන", "පෙබ", "මාර්", "අප්‍රේ", "මැයි", "ජූනි", "ජූලි", "අගෝ", "සැප්", "ඔක්", "නොවැ", "දෙසැ"],
};

const SHOP_OFFSET_MS = 5.5 * 60 * 60 * 1000; // Asia/Colombo, no summer time

/** The moment as a UTC date whose parts read as shop time. A plain day (YYYY-MM-DD) is that day. */
const inShop = (value: string | Date | null | undefined): Date | null => {
  if (!value) return null;
  const plainDay = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const d = new Date(value);
  if (isNaN(d.getTime())) return null;
  return plainDay ? d : new Date(d.getTime() + SHOP_OFFSET_MS);
};

/** "Tue 27 Oct" / "ඔක් 27 අඟහ.", with the year when asked. Empty when there is no date. */
export const billDay = (value: string | Date | null | undefined, lng: BillLanguage, withYear = false): string => {
  const d = inShop(value);
  if (!d) return "";
  const day = DAYS[lng][d.getUTCDay()];
  const month = MONTHS[lng][d.getUTCMonth()];
  const date = d.getUTCDate();
  const year = d.getUTCFullYear();
  return lng === "si" ? `${withYear ? `${year} ` : ""}${month} ${date} ${day}` : `${day} ${date} ${month}${withYear ? ` ${year}` : ""}`;
};

/** "5:30 pm". Empty for a plain day, and for money entered with a day but no time (kept as midnight). */
export const billTime = (value: string | Date | null | undefined): string => {
  if (!value || (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value))) return "";
  const raw = new Date(value);
  const d = inShop(value);
  if (!d) return "";
  const shopMidnight = d.getUTCHours() === 0 && d.getUTCMinutes() === 0;
  const utcMidnight = raw.getUTCHours() === 0 && raw.getUTCMinutes() === 0 && raw.getUTCSeconds() === 0 && raw.getUTCMilliseconds() === 0;
  if (shopMidnight || utcMidnight) return "";
  const h = d.getUTCHours();
  return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};
