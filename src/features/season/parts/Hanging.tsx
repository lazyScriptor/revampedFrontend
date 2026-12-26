import { memo, useState, type ReactNode } from "react";
import { Box } from "@mui/material";
import { useLook } from "../useLook";
import { bell, SCALE } from "./sound";

const COUNT = 26;
/**
 * A row of lights, lanterns or flags along the top bar. Press one: it rings and goes out, press again and it is lit.
 * A toy only, so the keyboard and screen readers pass over it. `draw` gets a colour and draws in a 22 x 36 box.
 */
export const Hanging = memo(function Hanging({ draw }: { draw: (colour: string) => ReactNode }) {
  const look = useLook();
  const [out, setOut] = useState<ReadonlySet<number>>(new Set());
  if (!look) return null;
  return (
    <Box
      aria-hidden="true"
      data-testid="season-lights"
      sx={{
        position: "absolute", inset: "0 0 auto 0", height: 20, zIndex: 1, display: "flex", justifyContent: "space-around", pointerEvents: "none",
        "@keyframes seasonGlow": { "50%": { opacity: 0.55 } },
        "@keyframes seasonSwing": { "20%": { transform: "rotate(18deg)" }, "50%": { transform: "rotate(-13deg)" }, "75%": { transform: "rotate(6deg)" } },
        "& > span": { width: 16, height: 20, pointerEvents: "auto", cursor: "pointer", opacity: 1, transition: "opacity .2s", WebkitTapHighlightColor: "transparent" },
        "& svg": { display: "block", width: 12, height: 20, mx: "auto", transformOrigin: "50% 0", animation: "seasonGlow 4s ease-in-out infinite" },
        "& > span:nth-of-type(3n) svg": { animationDelay: "-1.3s" },
        "& > span:nth-of-type(3n + 1) svg": { animationDelay: "-2.6s" },
        "@media (hover: hover)": { "& > span:hover svg": { animation: "seasonSwing .8s ease-in-out" } },
        // On a touch screen the buttons below them come first.
        "@media (hover: none)": { "& > span": { pointerEvents: "none" } },
        "& > span:nth-of-type(n + 12)": { display: { xs: "none", md: "block" } },
        "@media (prefers-reduced-motion: reduce)": { "& svg": { animation: "none !important" } },
      }}
    >
      {Array.from({ length: COUNT }, (_, i) => (
        <span
          key={i}
          style={out.has(i) ? { opacity: 0.3 } : undefined}
          onClick={() => {
            bell(SCALE[i % SCALE.length]);
            setOut((was) => {
              const now = new Set(was);
              if (!now.delete(i)) now.add(i);
              return now;
            });
          }}
        >
          <svg viewBox="0 0 22 36">{draw(look.toys[i % 4])}</svg>
        </span>
      ))}
    </Box>
  );
});

/** A small landscape at the foot of the menu, drawn in a 260 x 90 box. */
export function MenuScene({ children }: { children: ReactNode }) {
  return (
    <Box aria-hidden="true" data-testid="season-menu" sx={{ flexShrink: 0, height: 80, overflow: "hidden", pointerEvents: "none" }}>
      <svg viewBox="0 0 260 90" preserveAspectRatio="xMidYMax slice" style={{ display: "block", width: "100%", height: "100%" }}>{children}</svg>
    </Box>
  );
}
