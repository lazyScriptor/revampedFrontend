import { useNavigate } from "@tanstack/react-router";
import { Icon } from "@/components/ui/pictures";
import { useDashboardMoney } from "@/features/accounting/utils/currency";
import { useDashboardKPIs } from "../hooks/useDashboardHooks";
import { plain } from "../lib/figures";
import { CountCard } from "../components/CountCard";
import { C } from "../components/look";

export default function OutstandingDebtWidget() {
  const navigate = useNavigate();
  const { full } = useDashboardMoney();
  const query = useDashboardKPIs();
  const { outstandingBilled, outstandingRunning } = query.data ?? {};
  return (
    <CountCard
      widgetKey="outstanding_debt_kpi"
      value={query.data ? full(query.data.outstandingDebt) : undefined}
      colour={C.out}
      parts={
        outstandingBilled === undefined || !outstandingRunning
          ? undefined
          : [
              { word: "dashboard.simple.billed", value: plain(outstandingBilled) },
              { word: "dashboard.simple.running", value: plain(outstandingRunning), hint: "dashboard.simple.runningHint" },
            ]
      }
      wholeShop
      picture={<Icon name="cash" size={28} />}
      onSeeList={() => navigate({ to: "/reports/customers/collections", search: { owes_money: "1" } as any })}
      query={query}
    />
  );
}
