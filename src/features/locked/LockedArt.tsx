// One abstract picture per locked screen, drawn from shapes in the theme's colours.
import { useTheme } from "@mui/material/styles";

type Tone = "a" | "b" | "c" | "ink";
type Shape =
  | ["circle", number, number, number, Tone]
  | ["ring", number, number, number, Tone]
  | ["box", number, number, number, number, number, Tone]
  | ["path", string, Tone]
  | ["line", string, Tone];

const ART: Record<string, Shape[]> = {
  // Stacked coins beside a closed drawer.
  cash_locker: [["box", 36, 30, 92, 70, 16, "c"], ["circle", 82, 65, 20, "a"], ["ring", 82, 65, 9, "ink"], ["box", 142, 76, 44, 12, 6, "a"], ["box", 142, 60, 44, 12, 6, "b"], ["box", 142, 44, 44, 12, 6, "c"], ["circle", 164, 24, 8, "a"]],
  // A turning wheel and a tick: broken, then working again.
  maintenance: [["circle", 78, 62, 40, "c"], ["ring", 78, 62, 25, "a"], ["circle", 78, 62, 9, "ink"], ["box", 74, 10, 8, 18, 4, "a"], ["box", 74, 96, 8, 18, 4, "a"], ["box", 26, 58, 18, 8, 4, "a"], ["box", 112, 58, 18, 8, 4, "a"], ["circle", 158, 66, 28, "b"], ["line", "M146 67l9 9 17-19", "ink"]],
  accounting_overview: [["circle", 70, 62, 42, "c"], ["path", "M70 62V20a42 42 0 0 1 40 55z", "a"], ["circle", 70, 62, 18, "b"], ["box", 134, 30, 52, 14, 7, "a"], ["box", 134, 54, 38, 14, 7, "b"], ["box", 134, 78, 46, 14, 7, "c"]],
  accounting_expenses: [["path", "M54 14h72v88l-12-9-12 9-12-9-12 9-12-9-12 9z", "c"], ["box", 68, 32, 44, 8, 4, "a"], ["box", 68, 50, 44, 8, 4, "b"], ["box", 68, 68, 26, 8, 4, "b"], ["circle", 150, 74, 24, "a"], ["line", "M140 74h20", "ink"]],
  accounting_payments: [["box", 28, 34, 100, 62, 12, "c"], ["box", 28, 48, 100, 13, 0, "b"], ["box", 40, 74, 34, 9, 4, "a"], ["circle", 142, 50, 26, "a"], ["circle", 164, 74, 20, "b"], ["line", "M132 51l8 8 13-15", "ink"]],
  reports_financials: [["box", 38, 72, 22, 32, 6, "c"], ["box", 70, 54, 22, 50, 6, "b"], ["box", 102, 62, 22, 42, 6, "c"], ["box", 134, 32, 22, 72, 6, "a"], ["line", "M42 54l37-22 35 10 34-26", "ink"], ["circle", 150, 16, 8, "a"]],
  reports_equipment: [["ring", 68, 60, 36, "c"], ["path", "M68 24a36 36 0 0 1 31 54l-9-5a26 26 0 0 0-22-39z", "a"], ["circle", 68, 60, 12, "b"], ["box", 126, 28, 60, 16, 8, "c"], ["box", 126, 28, 46, 16, 8, "a"], ["box", 126, 54, 60, 16, 8, "c"], ["box", 126, 54, 28, 16, 8, "b"], ["box", 126, 80, 60, 16, 8, "c"], ["box", 126, 80, 52, 16, 8, "a"]],
  // A shield with three lights.
  customer_risk: [["path", "M100 10l50 18v32c0 26-22 42-50 50-28-8-50-24-50-50V28z", "c"], ["circle", 100, 34, 10, "b"], ["circle", 100, 60, 10, "a"], ["circle", 100, 86, 10, "ink"], ["circle", 38, 82, 10, "b"], ["circle", 168, 34, 14, "a"]],
  call_today: [["box", 62, 12, 52, 96, 14, "c"], ["circle", 88, 94, 5, "ink"], ["box", 74, 26, 28, 10, 5, "a"], ["box", 74, 44, 28, 10, 5, "b"], ["box", 74, 62, 28, 10, 5, "b"], ["line", "M128 44c10 8 10 24 0 32", "a"], ["line", "M142 32c18 14 18 42 0 56", "b"], ["circle", 36, 40, 12, "a"]],
  activity: [["line", "M46 22v76", "b"], ["circle", 46, 28, 10, "a"], ["circle", 46, 60, 10, "b"], ["circle", 46, 92, 10, "c"], ["box", 68, 20, 100, 16, 8, "a"], ["box", 68, 52, 76, 16, 8, "b"], ["box", 68, 84, 90, 16, 8, "c"], ["circle", 170, 60, 12, "a"]],
};

export function LockedArt({ id }: { id: string }) {
  const { palette } = useTheme();
  const fill: Record<Tone, [string, number]> = { a: [palette.primary.main, 1], b: [palette.primary.main, 0.5], c: [palette.primary.main, 0.2], ink: [palette.text.primary, 0.85] };
  return (
    <svg viewBox="0 0 200 120" width="100%" height="120" aria-hidden="true" data-testid={`art-${id}`}>
      {(ART[id] ?? []).map((s, i) => {
        const [color, opacity] = fill[s[s.length - 1] as Tone];
        const filled = { fill: color, fillOpacity: opacity };
        const stroked = { fill: "none", stroke: color, strokeOpacity: opacity, strokeWidth: 7, strokeLinecap: "round", strokeLinejoin: "round" } as const;
        if (s[0] === "circle") return <circle key={i} cx={s[1]} cy={s[2]} r={s[3]} {...filled} />;
        if (s[0] === "ring") return <circle key={i} cx={s[1]} cy={s[2]} r={s[3]} {...stroked} />;
        if (s[0] === "box") return <rect key={i} x={s[1]} y={s[2]} width={s[3]} height={s[4]} rx={s[5]} {...filled} />;
        if (s[0] === "path") return <path key={i} d={s[1]} {...filled} />;
        return <path key={i} d={s[1]} {...stroked} />;
      })}
    </svg>
  );
}
