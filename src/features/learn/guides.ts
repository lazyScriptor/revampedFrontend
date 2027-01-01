import { newBillGuide } from "./newBill";
import { billsGuide, settleGuide } from "./otherGuides";
import type { Guide } from "./types";

export const GUIDES: readonly Guide[] = [newBillGuide, billsGuide, settleGuide];

/** The stop on the new-bill road the half-made bill is at. */
export const stopOfBill = (cart: { selectedCustomer: any | null; lines: { kind: string; track_overdue?: boolean }[] }, asksDay: boolean): string => {
  if (!cart.selectedCustomer || cart.selectedCustomer.status === "Blacklisted") return "find";
  if (!cart.lines.length) return "pick";
  return asksDay && cart.lines.some((l) => l.kind === "rental" && !l.track_overdue) ? "day" : "money";
};
