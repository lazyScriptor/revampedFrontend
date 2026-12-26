import { Box, ButtonBase } from "@mui/material";
import { niceCeil } from "../lib/figures";
import { C, nums } from "./look";
import { Tip } from "./Tip";

export interface Column {
  key: string;
  value: number;
  /** Under the column; only given ones are printed. */
  axis?: string;
  /** Printed on top of the column. */
  label?: React.ReactNode;
  /** Bubble and screen reader text. */
  tip: string;
  colour?: string;
  faded?: boolean;
  pressed?: boolean;
  testId?: string;
}

export interface ColumnsProps {
  columns: Column[];
  /** Fixed top of the scale (100 for percent). Otherwise a round number above the biggest. */
  max?: number;
  /** Writes the gridline numbers. No gridlines without it. */
  tick?: (v: number) => string;
  onPress?: (key: string) => void;
  minHeight?: number;
}

/** Plain columns from a zero line. No animation, so they are there the moment the card is. */
export function Columns({ columns, max, tick, onPress, minHeight = 40 }: ColumnsProps) {
  const top = max ?? niceCeil(Math.max(0, ...columns.map((c) => c.value)));
  const bottom = niceCeil(Math.max(0, ...columns.map((c) => -c.value)));
  const span = top + bottom || 1;
  const pc = (v: number) => (v / span) * 100;
  const hasLabels = columns.some((c) => c.label != null);
  const hasAxis = columns.some((c) => c.axis);
  const lines = tick && top > 0 ? [top, top / 2, 0] : [0];
  if (tick && bottom > 0) lines.push(-bottom);
  const gutter = tick ? Math.max(...lines.map((v) => tick(v).length)) + 1 : 0;
  const slot = { flex: 1, minWidth: 0, px: "1px" } as const;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: minHeight + (hasAxis ? 18 : 0), width: "100%" }}>
      <Box sx={{ flex: 1, minHeight: 0, display: "flex", pt: hasLabels ? "20px" : tick ? "7px" : 0 }}>
        {tick && (
          <Box aria-hidden="true" sx={{ position: "relative", width: `${gutter}ch`, flexShrink: 0, fontSize: 12, color: "text.secondary", ...nums }}>
            {lines.map((v) => (
              <Box key={v} component="span" sx={{ position: "absolute", right: "6px", bottom: `${pc(v + bottom)}%`, transform: "translateY(50%)", lineHeight: 1, whiteSpace: "nowrap" }}>
                {tick(v)}
              </Box>
            ))}
          </Box>
        )}
        <Box sx={{ flex: 1, position: "relative", display: "flex", minWidth: 0 }}>
          {lines.map((v) => (
            <Box key={v} aria-hidden="true" sx={{ position: "absolute", left: 0, right: 0, bottom: `${pc(v + bottom)}%`, borderBottom: `1px solid ${v === 0 ? C.grey : C.line}` }} />
          ))}
          {columns.map((c, i) => {
            const down = c.value < 0;
            const height = Math.abs(pc(c.value));
            return (
              <Tip key={c.key} title={c.tip}>
                <ButtonBase
                  aria-label={c.tip}
                  aria-pressed={c.pressed}
                  data-testid={c.testId}
                  data-value={c.value}
                  onClick={onPress ? () => onPress(c.key) : undefined}
                  sx={{ ...slot, position: "relative", height: "100%", cursor: onPress ? "pointer" : "default", "&:hover": { bgcolor: (th) => (th.palette.mode === "dark" ? "action.hover" : "#0f172a0d") }, "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "text.primary" } }}
                >
                  <Box
                    component="span"
                    sx={{
                      position: "absolute",
                      left: "1px",
                      right: "1px",
                      maxWidth: 56,
                      mx: "auto",
                      height: `${height}%`,
                      minHeight: c.value ? "2px" : 0,
                      ...(down
                        ? { top: `${pc(top)}%`, borderRadius: "0 0 4px 4px", bgcolor: C.out }
                        : { bottom: `${pc(bottom)}%`, borderRadius: "4px 4px 0 0", bgcolor: c.colour ?? "primary.main" }),
                      opacity: c.faded ? 0.35 : 1,
                    }}
                  />
                  {c.label != null && (
                    <Box
                      component="span"
                      sx={{
                        position: "absolute",
                        bottom: `calc(${pc(bottom) + (down ? 0 : height)}% + 2px)`,
                        ...(columns.length > 10 && i < 2 ? { left: 0 } : columns.length > 10 && i > columns.length - 3 ? { right: 0 } : { left: "50%", transform: "translateX(-50%)" }),
                        fontSize: 12,
                        fontWeight: 800,
                        color: "text.primary",
                        whiteSpace: "nowrap",
                        lineHeight: 1.2,
                        pointerEvents: "none",
                        display: "flex",
                        alignItems: "center",
                        gap: "2px",
                        ...nums,
                      }}
                    >
                      {c.label}
                    </Box>
                  )}
                </ButtonBase>
              </Tip>
            );
          })}
        </Box>
      </Box>
      {hasAxis && (
        <Box aria-hidden="true" sx={{ display: "flex", pl: `${gutter}ch`, fontSize: 12, height: 18, flexShrink: 0, color: "text.secondary", ...nums }}>
          {columns.map((c, i) => (
            <Box key={c.key} sx={{ ...slot, position: "relative" }}>
              {c.axis && (
                <Box
                  component="span"
                  sx={{ position: "absolute", top: 2, whiteSpace: "nowrap", ...(i === 0 && columns.length > 10 ? { left: 0 } : i === columns.length - 1 && columns.length > 10 ? { right: 0 } : { left: "50%", transform: "translateX(-50%)" }) }}
                >
                  {c.axis}
                </Box>
              )}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}
