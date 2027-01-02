// Every guide, in the order the list shows them. To add one: write its file, put it here, and take its
// pictures (see scripts/learn/README.md).
import type { GroupId, Guide, Screen, Txt } from "../types";
import { newBillGuide } from "./newBill";
import { billsGuide } from "./bills";
import { settleGuide } from "./settle";
import { cashGuide } from "./cash";
import { dailyGuide } from "./daily";
import { customersGuide } from "./customers";
import { callsGuide } from "./calls";
import { messagesGuide } from "./messages";
import { machinesGuide } from "./machines";
import { repairsGuide } from "./repairs";
import { expensesGuide } from "./expenses";
import { homeGuide } from "./home";
import { startGuide } from "./start";
import { teamGuide } from "./team";
import { rulesGuide } from "./rules";

export const GUIDES: readonly Guide[] = [
  newBillGuide, billsGuide, settleGuide,
  customersGuide, callsGuide, messagesGuide,
  machinesGuide, repairsGuide,
  // On the dashboard the owner gets the daily check; everyone else, how to read the page.
  cashGuide, expensesGuide, dailyGuide, homeGuide,
  startGuide, teamGuide, rulesGuide,
];

export const GROUPS: readonly { id: GroupId; title: Txt }[] = [
  { id: "bills", title: ["බිල්", "Bills"] },
  { id: "people", title: ["කස්ටමර්ලා", "Customers"] },
  { id: "machines", title: ["මැෂින්", "Machines"] },
  { id: "money", title: ["සල්ලි", "Money"] },
  { id: "setup", title: ["කඩේ හදාගන්න", "Setting up the shop"] },
];

const fits = (s: Screen, path: string, search: Record<string, unknown>) => s.path === path && Object.entries(s.search ?? {}).every(([k, v]) => search[k] === v);

/** The guide for the screen that is open, out of the ones this person may see. Null when it has none. */
export const guideFor = (guides: readonly Guide[], pathname: string, search: Record<string, unknown> = {}): { id: string; stop: string | null } | null => {
  const path = pathname.replace(/\/$/, "");
  const found = guides.flatMap((g) => g.screens.filter((s) => fits(s, path, search)).map((s) => ({ id: g.id, stop: s.stop ?? null, exact: Object.keys(s.search ?? {}).length })));
  // The one that says most about the address wins; then the order of the list.
  const best = found.sort((a, b) => b.exact - a.exact)[0];
  return best ? { id: best.id, stop: best.stop } : null;
};

/** The stop on the new-bill road the half-made bill is at. */
export const stopOfBill = (cart: { selectedCustomer: any | null; lines: { kind: string; track_overdue?: boolean }[] }, asksDay: boolean): string => {
  if (!cart.selectedCustomer || cart.selectedCustomer.status === "Blacklisted") return "find";
  if (!cart.lines.length) return "pick";
  return asksDay && cart.lines.some((l) => l.kind === "rental" && !l.track_overdue) ? "day" : "money";
};
