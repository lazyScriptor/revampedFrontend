import { useNavigate } from "@tanstack/react-router";
import { useAuthStore } from "@/stores/useAuthStore";

/** "See all" opens the full report; people who can't open reports go to the bills page instead. */
export function useSeeAllBills(filter: "owes_money" | "not_returned") {
  const navigate = useNavigate();
  const mayOpenReport = useAuthStore((s) => s.hasPermission("inventory_permission"));
  return () =>
    mayOpenReport
      ? navigate({ to: "/reports/customers/collections", search: { [filter]: "1" } as any })
      : navigate({ to: "/invoices", search: { mode: "manage" } as any });
}
