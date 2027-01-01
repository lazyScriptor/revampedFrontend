// The main screens that can be shown locked when a shop's plan doesn't have them. The console
// decides which are shown (plan key `locked.<id>`); only the shop's top admin sees them.
import { tk } from "@/i18n/marker";
import type { TenantPlan } from "@/stores/useAuthStore";

export type PreviewShape = "tiles" | "bars" | "table" | "cards";
export interface LockedDef {
  id: string;
  feature: string;
  name: string;
  preview: PreviewShape;
  to: string;
  search?: Record<string, string>;
  title: string;
  points: [string, string, string];
}

export const LOCKED_SCREENS: LockedDef[] = [
  { id: "cash_locker", feature: "cash_locker", preview: "tiles", to: "/locker", name: tk("locked.cash_locker.name"), title: tk("locked.cash_locker.title"), points: [tk("locked.cash_locker.b1"), tk("locked.cash_locker.b2"), tk("locked.cash_locker.b3")] },
  { id: "maintenance", feature: "maintenance", preview: "cards", to: "/maintenance", name: tk("locked.maintenance.name"), title: tk("locked.maintenance.title"), points: [tk("locked.maintenance.b1"), tk("locked.maintenance.b2"), tk("locked.maintenance.b3")] },
  { id: "accounting_overview", feature: "accounting.overview", preview: "bars", to: "/accounting", search: { tab: "overview" }, name: tk("locked.accounting_overview.name"), title: tk("locked.accounting_overview.title"), points: [tk("locked.accounting_overview.b1"), tk("locked.accounting_overview.b2"), tk("locked.accounting_overview.b3")] },
  { id: "accounting_expenses", feature: "accounting.expenses", preview: "table", to: "/accounting", search: { tab: "expenses" }, name: tk("locked.accounting_expenses.name"), title: tk("locked.accounting_expenses.title"), points: [tk("locked.accounting_expenses.b1"), tk("locked.accounting_expenses.b2"), tk("locked.accounting_expenses.b3")] },
  { id: "accounting_payments", feature: "accounting.payments", preview: "table", to: "/accounting", search: { tab: "payments" }, name: tk("locked.accounting_payments.name"), title: tk("locked.accounting_payments.title"), points: [tk("locked.accounting_payments.b1"), tk("locked.accounting_payments.b2"), tk("locked.accounting_payments.b3")] },
  { id: "reports_financials", feature: "reports.financials", preview: "bars", to: "/reports", search: { category: "financials" }, name: tk("locked.reports_financials.name"), title: tk("locked.reports_financials.title"), points: [tk("locked.reports_financials.b1"), tk("locked.reports_financials.b2"), tk("locked.reports_financials.b3")] },
  { id: "reports_equipment", feature: "reports.equipment", preview: "bars", to: "/reports", search: { category: "equipment" }, name: tk("locked.reports_equipment.name"), title: tk("locked.reports_equipment.title"), points: [tk("locked.reports_equipment.b1"), tk("locked.reports_equipment.b2"), tk("locked.reports_equipment.b3")] },
  { id: "customer_risk", feature: "customers.risk", preview: "cards", to: "/settings/new-bill", name: tk("locked.customer_risk.name"), title: tk("locked.customer_risk.title"), points: [tk("locked.customer_risk.b1"), tk("locked.customer_risk.b2"), tk("locked.customer_risk.b3")] },
  { id: "call_today", feature: "customers.call_today", preview: "table", to: "/call-today", name: tk("locked.call_today.name"), title: tk("locked.call_today.title"), points: [tk("locked.call_today.b1"), tk("locked.call_today.b2"), tk("locked.call_today.b3")] },
  { id: "activity", feature: "activity", preview: "table", to: "/activity", name: tk("locked.activity.name"), title: tk("locked.activity.title"), points: [tk("locked.activity.b1"), tk("locked.activity.b2"), tk("locked.activity.b3")] },
];

export const SCREEN_NAMES: Record<string, string> = Object.fromEntries(LOCKED_SCREENS.map((s) => [s.id, s.name]));

/** The locked screens this person should be shown: a top admin, a part the plan lacks, switched on. */
export const lockedFor = (plan: TenantPlan | null | undefined, topAdmin: boolean | undefined) =>
  plan && topAdmin ? LOCKED_SCREENS.filter((s) => plan.features[s.feature] === false && plan.features[`locked.${s.id}`] === true) : [];
