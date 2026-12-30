import { useNavigate } from "@tanstack/react-router";
import { Icon } from "@/components/ui/pictures";
import { useDashboardKPIs } from "../hooks/useDashboardHooks";
import { plain } from "../lib/figures";
import { CountCard } from "../components/CountCard";

export default function ActiveRentalsWidget() {
  const navigate = useNavigate();
  const query = useDashboardKPIs();
  const { activeRentalsCount = 0, openBillsCount, waitingBillsCount } = query.data ?? {};
  return (
    <CountCard
      widgetKey="active_rentals_kpi"
      value={query.data ? plain(openBillsCount ?? activeRentalsCount) : undefined}
      parts={
        waitingBillsCount
          ? [
              { word: "dashboard.simple.billsOut", value: plain(activeRentalsCount) },
              { word: "dashboard.simple.billsBack", value: plain(waitingBillsCount), hint: "dashboard.simple.billsBackHint" },
            ]
          : undefined
      }
      wholeShop
      picture={<Icon name="list" size={28} />}
      onSeeList={() => navigate({ to: "/invoices", search: { mode: "manage" } as any })}
      query={query}
    />
  );
}
