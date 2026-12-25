import { useNavigate } from "@tanstack/react-router";
import { Icon } from "@/components/ui/pictures";
import { useDashboardKPIs } from "../hooks/useDashboardHooks";
import { plain } from "../lib/figures";
import { CountCard } from "../components/CountCard";

export default function ActiveRentalsWidget() {
  const navigate = useNavigate();
  const query = useDashboardKPIs();
  return (
    <CountCard
      widgetKey="active_rentals_kpi"
      value={query.data ? plain(query.data.activeRentalsCount) : undefined}
      wholeShop
      picture={<Icon name="list" size={28} />}
      onSeeList={() => navigate({ to: "/invoices", search: { mode: "manage" } as any })}
      query={query}
    />
  );
}
