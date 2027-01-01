import { newBillGuide } from "./newBill";
import { billsGuide, settleGuide } from "./otherGuides";
import { cashGuide, dailyGuide, startGuide } from "./shopGuides";
import type { Guide, GuideId } from "./types";

export const GUIDES: readonly Guide[] = [newBillGuide, billsGuide, settleGuide, startGuide, cashGuide, dailyGuide];

/** Guides shown side by side at the top of the window. */
export const GROUPS: readonly (readonly GuideId[])[] = [["new", "bills", "settle"], ["start", "cash", "daily"]];

/** The stop on the new-bill road the half-made bill is at. */
export const stopOfBill = (cart: { selectedCustomer: any | null; lines: { kind: string; track_overdue?: boolean }[] }, asksDay: boolean): string => {
  if (!cart.selectedCustomer || cart.selectedCustomer.status === "Blacklisted") return "find";
  if (!cart.lines.length) return "pick";
  return asksDay && cart.lines.some((l) => l.kind === "rental" && !l.track_overdue) ? "day" : "money";
};
