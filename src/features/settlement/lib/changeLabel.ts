import type { TFunction } from "i18next";
import type { BillChange } from "../types";
import { fmtLkr, methodLabel } from "./format";

/** One line in words for a change on a bill, in the given language (receipt, WhatsApp, review). */
export function changeLabel(t: TFunction, c: BillChange, lng?: string): string {
  const o = lng ? { lng } : {};
  switch (c.kind) {
    case "return":
      return t("settlement.change.returned", { ...o, count: c.qty ?? 0 });
    case "damaged":
      return t("settlement.change.damaged", { ...o, count: c.qty ?? 0 });
    case "late_fee":
      return t("settlement.change.lateFee", { ...o, amount: fmtLkr(c.amount, lng) });
    case "extra_days":
      return t("settlement.change.extraDays", { ...o, amount: fmtLkr(c.amount, lng) });
    case "early":
      return t("settlement.change.unusedDays", { ...o, amount: fmtLkr(c.amount, lng) });
    case "discount": {
      const reason = lng?.startsWith("si") ? c.reason_si : c.reason_en;
      return reason
        ? t("settlement.change.discountWithReason", { ...o, amount: fmtLkr(c.amount, lng), reason })
        : t("settlement.change.discount", { ...o, amount: fmtLkr(c.amount, lng) });
    }
    case "wallet":
      return t("settlement.change.wallet", { ...o, amount: fmtLkr(c.amount, lng) });
    case "payment":
    default:
      return t("settlement.change.paid", { ...o, amount: fmtLkr(c.amount, lng), method: methodLabel(lng ? ((k: string) => t(k, o)) as TFunction : t, c.method ?? "") });
  }
}
