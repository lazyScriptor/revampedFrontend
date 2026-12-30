// The sums behind the dashboard pictures. Pure, so they can be tested.
import { addDaysLocal } from "@/lib/dates";
import type { KPIData, OpenInvoiceAgeDays, OpenInvoiceBucketKey } from "../types";

export const num = (v: unknown) => Number(v) || 0;

/** "45,710": whole units, no currency. The card says "Rs." once. */
export const plain = (v: number) => Math.round(num(v)).toLocaleString("en-US");

/** "16K": only for axes and column labels. */
export const short = (v: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(num(v));

export interface Day {
  date: string;
  value: number;
}

/** Every calendar day of the chosen dates. The server only sends days that had a payment; a day without one really is 0. */
export function fillDays(trend: KPIData["revenueTrend"], from: string, to: string): Day[] {
  const byDay = new Map<string, number>();
  for (const d of trend) {
    const key = String(d.date).slice(0, 10);
    byDay.set(key, (byDay.get(key) ?? 0) + num(d.revenue));
  }
  const days: Day[] = [];
  if (!from || !to) return days; // a cleared date box
  for (let date = from; date <= to && days.length < 3700; date = addDaysLocal(date, 1)) {
    days.push({ date, value: byDay.get(date) ?? 0 });
  }
  return days;
}

/** More days than fit as columns are drawn as months, so the picture still adds up to the whole period. */
export const MAX_DAY_COLUMNS = 92;

export function byMonth(days: Day[]): Day[] {
  const months = new Map<string, number>();
  for (const d of days) months.set(d.date.slice(0, 7), (months.get(d.date.slice(0, 7)) ?? 0) + d.value);
  return [...months].map(([month, value]) => ({ date: `${month}-01`, value }));
}

/** The latest day with money beside the first one. One day against one day, so no percent. */
export interface Comparison {
  on: string;
  now: number;
  since: string;
  then: number;
}

export function trendChange(trend: KPIData["revenueTrend"] | undefined): Comparison | null {
  if (!trend || trend.length < 2) return null;
  const first = trend[0];
  const last = trend[trend.length - 1];
  return { on: String(last.date).slice(0, 10), now: num(last.revenue), since: String(first.date).slice(0, 10), then: num(first.revenue) };
}

export type MoneyPart = "in" | "spent" | "wear";

/**
 * The parts to draw above "what is left". Only parts that really add up to netProfit are
 * returned; if none do, nothing is drawn rather than a wrong sum.
 */
export function moneyParts(k: Pick<KPIData, "totalRevenue" | "totalExpenses" | "netProfit" | "depreciation">): { key: MoneyPart; value: number }[] {
  const income = num(k.totalRevenue);
  const spent = num(k.totalExpenses);
  const wear = num(k.depreciation);
  const net = num(k.netProfit);
  const adds = (rest: number) => Math.abs(income - rest - net) < 1;
  const base = [{ key: "in" as const, value: income }, { key: "spent" as const, value: spent }];
  if (adds(spent + wear)) return k.depreciation === undefined ? base : [...base, { key: "wear" as const, value: wear }];
  if (adds(spent)) return base;
  return [];
}

/** Ten machine pictures: never none filled while one is out, never ten while one is in. */
export function filledOfTen(rented: number, owned: number): number {
  if (owned <= 0 || rented <= 0) return 0;
  if (rented >= owned) return 10;
  return Math.min(9, Math.max(1, Math.round((rented / owned) * 10)));
}

export const BUCKETS: { key: OpenInvoiceBucketKey; label: string; fallback: string; min: number; filter: OpenInvoiceAgeDays; colour: string }[] = [
  { key: "0_7", label: "dashboard.openInvoices.bucket0_7", fallback: "0–7d", min: 0, filter: 0, colour: "var(--gg-age0, #FCA5A5)" },
  { key: "8_14", label: "dashboard.openInvoices.bucket8_14", fallback: "8–14d", min: 8, filter: 7, colour: "var(--gg-age1, #F87171)" },
  { key: "15_30", label: "dashboard.openInvoices.bucket15_30", fallback: "15–30d", min: 15, filter: 14, colour: "var(--gg-age2, #EF4444)" },
  { key: "31_90", label: "dashboard.openInvoices.bucket31_90", fallback: "31–90d", min: 31, filter: 30, colour: "var(--gg-age3, #B91C1C)" },
  { key: "90_plus", label: "dashboard.openInvoices.bucket90Plus", fallback: "90+d", min: 91, filter: 90, colour: "var(--gg-age4, #7F1D1D)" },
];

/** Whether the age filter includes this whole column. */
export const bucketInFilter = (key: OpenInvoiceBucketKey, olderThanDays: OpenInvoiceAgeDays) =>
  (BUCKETS.find((b) => b.key === key)?.min ?? 0) >= olderThanDays;

/** A round number at or above the biggest value, so the middle gridline is round too. */
export function niceCeil(v: number): number {
  if (v <= 0) return 0;
  const pow = 10 ** Math.floor(Math.log10(v));
  return ([1, 2, 4, 6, 8, 10].find((s) => s * pow >= v) ?? 10) * pow;
}

/** Monday-first weeks of one month ("YYYY-MM"); null = not in this month. */
export function monthWeeks(month: string): (string | null)[][] {
  const [y, m] = month.split("-").map(Number);
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const count = new Date(y, m, 0).getDate();
  const cells: (string | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
  ];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

/** A "YYYY-MM-DD" as a local date (never shifted by the time zone). */
export const localDate = (ymd: string) => {
  const [y, m, d] = String(ymd).slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};
