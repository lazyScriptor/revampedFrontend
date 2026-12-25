import { useNavigate } from "@tanstack/react-router";
import { Icon } from "@/components/ui/pictures";
import { useDashboardMoney } from "@/features/accounting/utils/currency";
import { useDashboardKPIs } from "../hooks/useDashboardHooks";
import { CountCard } from "../components/CountCard";
import { C } from "../components/look";

export default function OutstandingDebtWidget() {
  const navigate = useNavigate();
  const { full } = useDashboardMoney();
  const query = useDashboardKPIs();
  return (
    <CountCard
      widgetKey="outstanding_debt_kpi"
      value={query.data ? full(query.data.outstandingDebt) : undefined}
      colour={C.out}
      wholeShop
      picture={<Icon name="cash" size={28} />}
      onSeeList={() => navigate({ to: "/reports/customers/collections", search: { owes_money: "1" } as any })}
      query={query}
    />
  );
}
