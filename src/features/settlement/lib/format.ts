import type { TFunction } from "i18next";
import i18n from "@/i18n";

export const MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
export const NUM = { fontVariantNumeric: "tabular-nums" } as const;

export const isSinhala = (lang?: string) => Boolean(lang && lang.startsWith("si"));

/** 12,500 or 12,500.50 — never "NaN". */
export const fmtAmount = (n: number) => {
  const v = Number.isFinite(n) ? n : 0;
  return Number.isInteger(Math.round(v * 100) / 100)
    ? Math.round(v).toLocaleString("en-US")
    : v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

/** One currency mark per language, as in the rest of the Sinhala app: "රු." in Sinhala, "Rs" in English. */
export const currencyMark = (lng?: string) => (isSinhala(lng ?? i18n.language) ? "රු." : "Rs");

export const fmtLkr = (n: number, lng?: string) => `${currencyMark(lng)} ${fmtAmount(n)}`;

export const billNo = (id: number) => `INV-${id}`;

export const machineName = (
  m: { equipment_name: string; equipment_name_si?: string | null },
  lang?: string,
) => (isSinhala(lang) && m.equipment_name_si ? m.equipment_name_si : m.equipment_name);

/** "14 Nov" style short date in the UI language. */
export const shortDate = (value: string | null | undefined, lang?: string) => {
  if (!value) return "";
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(isSinhala(lang) ? "si-LK" : "en-GB", { day: "numeric", month: "short" }).format(d);
};

/** Parse what the cashier typed ("12,500", "12500.5") into a number, or null when empty. */
export const parseAmount = (raw: string): number | null => {
  const cleaned = raw.replace(/[^\d.]/g, "");
  if (cleaned === "") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
};

export const methodLabel = (t: TFunction, method: string) => {
  switch (method) {
    case "Cash":
      return t("settlement.method.cash");
    case "Card":
      return t("settlement.method.card");
    case "Bank Transfer":
      return t("settlement.method.transfer");
    case "Cheque":
      return t("settlement.method.cheque");
    case "WalletDeposit":
      return t("settlement.method.wallet");
    default:
      return method;
  }
};

export const PAYMENT_METHODS = ["Cash", "Card", "Bank Transfer", "Cheque"] as const;

/**
 * Group what the cashier types as they type ("12000" -> "12,000"), keeping up to two decimals and a
 * trailing point. Returns the text and where the caret goes: after the same number of digits.
 */
export const groupTyping = (raw: string, caret: number): { text: string; caret: number } => {
  const digitsBefore = raw.slice(0, caret).replace(/[^\d.]/g, "").length;
  const clean = raw.replace(/[^\d.]/g, "");
  const [intRaw, ...rest] = clean.split(".");
  const int = intRaw.replace(/^0+(?=\d)/, "");
  const dec = rest.length ? `.${rest.join("").slice(0, 2)}` : "";
  const text = (int ? Number(int).toLocaleString("en-US") : rest.length ? "0" : "") + dec;
  let seen = 0;
  let pos = 0;
  while (pos < text.length && seen < digitsBefore) {
    if (/[\d.]/.test(text[pos])) seen++;
    pos++;
  }
  return { text, caret: pos };
};
