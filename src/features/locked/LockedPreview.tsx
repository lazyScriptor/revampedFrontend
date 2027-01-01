// A made-up picture of a screen, blurred behind the locked card. Fixed numbers only: it asks the
// server for nothing and must never look like this shop's own figures.
import { Box } from "@mui/material";
import { alpha } from "@mui/material/styles";
import type { PreviewShape } from "./screens";

const num = { fontVariantNumeric: "tabular-nums", fontWeight: 900 } as const;
const card = { border: "1px solid", borderColor: "divider", borderRadius: 3, bgcolor: "background.paper", p: 2 } as const;
const bar = (w: string | number, tone = 0.25) => <Box sx={{ height: 10, width: w, borderRadius: 5, bgcolor: (th) => alpha(th.palette.text.primary, tone) }} />;
const amber = (a: number) => (th: any) => alpha(th.palette.primary.main, a);

const FIGURES = ["1,111", "2,222", "3,333"];
const HEIGHTS = [38, 64, 50, 82, 44, 70, 92, 56, 76, 62, 88, 48];

function Figures() {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 2 }}>
      {FIGURES.map((f) => (
        <Box key={f} sx={card}>
          {bar("50%")}
          <Box sx={{ mt: 1.5, fontSize: 26, ...num }}>{f}</Box>
        </Box>
      ))}
    </Box>
  );
}

export function LockedPreview({ shape }: { shape: PreviewShape }) {
  return (
    <Box data-testid="locked-preview" aria-hidden="true" sx={{ filter: "blur(5px)", userSelect: "none", pointerEvents: "none", display: "flex", flexDirection: "column", gap: 2, p: 1, overflow: "hidden" }}>
      {bar(180, 0.5)}
      <Figures />
      {shape === "bars" && (
        <Box sx={{ ...card, display: "flex", alignItems: "flex-end", gap: 1.5, height: 300 }}>
          {HEIGHTS.map((h, i) => <Box key={i} sx={{ flex: 1, height: `${h}%`, borderRadius: 2, bgcolor: amber(i % 3 === 0 ? 0.9 : 0.45) }} />)}
        </Box>
      )}
      {shape === "table" && (
        <Box sx={{ ...card, display: "flex", flexDirection: "column", gap: 2.5 }}>
          {[70, 55, 80, 45, 65, 75, 50].map((w, i) => (
            <Box key={i} sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <Box sx={{ width: 28, height: 28, borderRadius: "50%", bgcolor: amber(0.5), flexShrink: 0 }} />
              <Box sx={{ flex: 1 }}>{bar(`${w}%`)}</Box>
              <Box sx={num}>{`${i + 1},000`}</Box>
            </Box>
          ))}
        </Box>
      )}
      {(shape === "tiles" || shape === "cards") && (
        <Box sx={{ display: "grid", gridTemplateColumns: shape === "tiles" ? "repeat(4, 1fr)" : "repeat(3, 1fr)", gap: 2 }}>
          {Array.from({ length: shape === "tiles" ? 12 : 6 }, (_, i) => (
            <Box key={i} sx={{ ...card, height: shape === "tiles" ? 100 : 150, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <Box sx={{ width: 34, height: 34, borderRadius: shape === "tiles" ? 2 : "50%", bgcolor: amber(i % 2 ? 0.35 : 0.8) }} />
              {bar("70%")}
              {bar("40%")}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}
