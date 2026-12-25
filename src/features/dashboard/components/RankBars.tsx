import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import { nums } from "./look";

export interface RankRow {
  key: string | number;
  picture: ReactNode;
  name: string;
  value: number;
  valueText: string;
  sub?: string;
}

const MEDALS = ["#B8860B", "#64748B", "#92501E"];

/** Longest first: picture, name, a bar in one colour, and the amount at its end. */
export function RankBars({ rows, medals = false }: { rows: RankRow[]; medals?: boolean }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: "6px" }}>
      {rows.map((r, i) => (
        <Box component="li" key={r.key} sx={{ display: "flex", alignItems: "center", gap: "10px", minHeight: 44 }}>
          {medals && (
            <Box
              component="span"
              data-testid={i < 3 ? "medal" : undefined}
              sx={{ width: 26, height: 26, flexShrink: 0, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 800, color: i < 3 ? "#fff" : "text.secondary", bgcolor: MEDALS[i] ?? "transparent", ...nums }}
            >
              {i + 1}
            </Box>
          )}
          {r.picture}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", gap: "8px", alignItems: "baseline" }}>
              <Typography noWrap sx={{ fontSize: 14, fontWeight: 700, minWidth: 0 }}>{r.name}</Typography>
              <Typography sx={{ fontSize: 14, fontWeight: 800, whiteSpace: "nowrap", ...nums }}>{r.valueText}</Typography>
            </Box>
            <Box sx={{ height: 8, mt: "3px" }}>
              <Box sx={{ height: "100%", width: `${r.value > 0 ? Math.max(2, (r.value / max) * 100) : 0}%`, bgcolor: "primary.main", borderRadius: "0 4px 4px 0" }} />
            </Box>
            {r.sub && <Typography noWrap sx={{ fontSize: 12, color: "text.secondary", ...nums }}>{r.sub}</Typography>}
          </Box>
        </Box>
      ))}
    </Box>
  );
}
