// Money for each calendar day: as columns, and as the table behind them.
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/ui/pictures";
import { useDashboardMoney } from "@/features/accounting/utils/currency";
import { MAX_DAY_COLUMNS, byMonth, plain, short, type Day } from "../lib/figures";
import { Columns } from "./Columns";
import { DataTable } from "./DataTable";
import { useDates } from "./useDates";

const QUIET = "var(--gg-line, #C3CCDA)";

export function bestOf(days: Day[]): Day | null {
  return days.reduce<Day | null>((best, d) => (d.value > (best?.value ?? 0) ? d : best), null);
}

/** One column a day; one a month when there are too many days to tell apart. */
export function DayColumns({ days: all, today, mini = false }: { days: Day[]; today: string; mini?: boolean }) {
  const { t } = useTranslation();
  const { format: formatDay } = useDates();
  const { full } = useDashboardMoney();
  const months = all.length > MAX_DAY_COLUMNS;
  const days = months ? byMonth(all) : all;
  const format = (date: string) => (months ? formatDay(date, { month: "short", year: "numeric" }) : formatDay(date));
  const best = bestOf(days);
  const middle = Math.floor(days.length / 2);
  return (
    <Columns
      minHeight={mini ? 14 : 90}
      tick={mini ? undefined : short}
      columns={days.map((d, i) => ({
        key: d.date,
        value: d.value,
        colour: d.date === today ? "primary.main" : QUIET,
        tip: `${format(d.date)}${d.date === today ? ` (${t("dashboard.simple.today")})` : ""}: ${full(d.value)}`,
        testId: mini ? undefined : `day-${d.date}`,
        axis: !mini && (i === 0 || i === middle || i === days.length - 1) ? format(d.date) : undefined,
        label: mini ? undefined : d.date === best?.date ? (
          <>
            <Icon name="star" size={11} />
            {short(d.value)}
          </>
        ) : d.date === today && d.value !== 0 ? (
          short(d.value)
        ) : undefined,
      }))}
    />
  );
}

export function DayTable({ days }: { days: Day[] }) {
  const { t } = useTranslation();
  const { format } = useDates();
  const { full } = useDashboardMoney();
  return (
    <DataTable
      rows={[...days].reverse()}
      rowKey={(d) => d.date}
      fields={[
        { label: t("dashboard.simple.date"), value: (d) => d.date, show: (d) => format(d.date, { weekday: "short", day: "numeric", month: "short" }) },
        { label: `${t("dashboard.simple.amount")} (${full(0).split(" ")[0]})`, value: (d) => d.value, show: (d) => plain(d.value), right: true },
      ]}
    />
  );
}
