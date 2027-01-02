// The first page of a guide: every step as a stop on a road. Press a stop to open its lesson.
import { useId } from "react";
import { Box, ButtonBase } from "@mui/material";
import { Icon } from "@/components/ui/pictures";
import { say, UI } from "./words";
import type { Lang, Station } from "./types";

type Point = [x: number, y: number];

/** Stops on two rows that turn back at the right (three or fewer: one row); on a phone they zigzag down. */
export const placeStops = (count: number, tall: boolean): { points: Point[]; width: number; height: number } => {
  if (tall) return { width: 340, height: count * 128 + 30, points: Array.from({ length: count }, (_, i) => [i % 2 ? 262 : 78, 66 + i * 128] as Point) };
  if (count <= 3) return { width: 1000, height: 290, points: Array.from({ length: count }, (_, i) => [count === 1 ? 500 : 160 + (i * 680) / (count - 1), i % 2 ? 118 : 92] as Point) };
  const top = Math.ceil(count / 2);
  const low = count - top;
  const x = (i: number, n: number) => 110 + (i * 780) / Math.max(1, n - 1);
  const points: Point[] = [];
  for (let i = 0; i < top; i++) points.push([x(i, top), i % 2 ? 128 : 98]);
  // The lower row runs back from the right, sitting between the stops above it.
  for (let i = 0; i < low; i++) points.push([low === top ? x(top - 1 - i, top) : 760 - (i * 520) / Math.max(1, low - 1), i % 2 ? 388 : 358]);
  return { width: 1000, height: 500, points };
};

const road = (p: Point[], tall: boolean) =>
  p.reduce((d, [x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [px, py] = p[i - 1];
    if (tall) return `${d} C${px} ${(py + y) / 2 + 14} ${x} ${(py + y) / 2 - 14} ${x} ${y}`;
    if (Math.abs(y - py) > 100) return `${d} C${px + 130} ${py + 20} ${Math.max(px, x) + 130} ${y} ${x} ${y}`;
    return `${d} C${(px + x) / 2} ${py} ${(px + x) / 2} ${y} ${x} ${y}`;
  }, "");

const INK = "#0F172A";

function Scene({ stations, lang, now, onOpen, tall }: RoadMapProps & { tall: boolean }) {
  const id = useId();
  const { points, width, height } = placeStops(stations.length, tall);
  const d = road(points, tall);
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <Box sx={{ position: "relative", width: "100%", maxWidth: tall ? 420 : 1040, mx: "auto", aspectRatio: `${width} / ${height}`, borderRadius: "24px", overflow: "hidden", color: INK, bgcolor: "#FFF6E0", containerType: "inline-size" }}>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE9B8" /><stop offset="1" stopColor="#FFF8E8" /></linearGradient>
        </defs>
        <rect width={width} height={height} fill={`url(#${id})`} />
        <circle cx={width - 46} cy="40" r="25" fill="#FFC93C" />
        <g fill="#fff" opacity=".9">
          <ellipse cx={width * 0.36} cy="28" rx="34" ry="10" /><ellipse cx={width * 0.38} cy="21" rx="18" ry="10" />
        </g>
        <path d={`M0 ${height * 0.58} Q${width * 0.25} ${height * 0.46} ${width * 0.5} ${height * 0.57} T${width} ${height * 0.53} V${height} H0Z`} fill="#CDE7B0" />
        <path d={`M0 ${height * 0.84} Q${width * 0.3} ${height * 0.74} ${width * 0.6} ${height * 0.84} T${width} ${height * 0.8} V${height} H0Z`} fill="#B4D98F" />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={d} stroke="#8A94A3" strokeWidth={tall ? 34 : 46} />
          <path d={d} stroke="#4B5563" strokeWidth={tall ? 29 : 40} />
          <path d={d} stroke="#FDE68A" strokeWidth="3.5" strokeDasharray="13 15" />
        </g>
      </svg>
      <Box component="ol" sx={{ m: 0, p: 0, listStyle: "none" }}>
        {stations.map((s, i) => {
          const here = now === i;
          const [x, y] = points[i];
          return (
            <Box component="li" key={s.lesson} sx={{ position: "absolute", left: pct(x, width), top: pct(y, height), width: tall ? "46cqw" : "21cqw", transform: `translate(-50%, ${tall ? "-34px" : "-3.9cqw"})`, zIndex: here ? 2 : 1 }}>
              <ButtonBase
                focusRipple
                data-testid={`stop-${s.lesson}`}
                aria-current={here ? "step" : undefined}
                onClick={() => onOpen(s.lesson)}
                sx={{ width: "100%", flexDirection: "column", borderRadius: "18px", color: INK, "&.Mui-focusVisible": { outline: `3px solid ${INK}` }, "&:hover .face": { transform: "scale(1.07)" } }}
              >
                <Box
                  className="face"
                  sx={{
                    position: "relative", width: tall ? 68 : "7.8cqw", height: tall ? 68 : "7.8cqw", borderRadius: "50%", bgcolor: s.colour, color: "#fff", border: "4px solid #fff", display: "grid", placeItems: "center",
                    boxShadow: here ? "0 0 0 6px #F5A800, 0 6px 16px rgba(0,0,0,.3)" : "0 5px 12px rgba(0,0,0,.25)", transition: "transform .15s", "& svg": { width: "52%", height: "52%" },
                    "@media (prefers-reduced-motion: no-preference)": here ? { animation: "learn-here 1.4s ease-in-out infinite alternate", "@keyframes learn-here": { to: { boxShadow: "0 0 0 11px rgba(245,168,0,.55), 0 6px 16px rgba(0,0,0,.3)" } } } : {},
                  }}
                >
                  <Icon name={s.icon} size={34} />
                  <Box component="span" sx={{ position: "absolute", top: "-9%", left: "-12%", width: "40%", minWidth: 24, aspectRatio: "1", borderRadius: "50%", bgcolor: INK, color: "#fff", border: "2px solid #fff", fontSize: tall ? 14 : "1.55cqw", fontWeight: 900, display: "grid", placeItems: "center", fontVariantNumeric: "tabular-nums" }}>{i + 1}</Box>
                </Box>
                <Box sx={{ mt: "6px", px: tall ? "9px" : "1.1cqw", py: tall ? "4px" : ".6cqw", borderRadius: "12px", bgcolor: "rgba(255,255,255,.95)", boxShadow: "0 2px 6px rgba(0,0,0,.12)", textAlign: "center", maxWidth: "100%" }}>
                  <Box sx={{ fontSize: tall ? 16 : "max(14px, 1.9cqw)", fontWeight: 900, lineHeight: 1.35 }}>{say(s.title, lang)}</Box>
                  <Box sx={{ fontSize: tall ? 12.5 : "max(12px, 1.35cqw)", fontWeight: 600, lineHeight: 1.4 }}>{say(s.text, lang)}</Box>
                  {here && <Box sx={{ mt: "3px", px: "8px", py: "2px", borderRadius: "9px", bgcolor: "#F5A800", fontSize: tall ? 12 : "max(12px, 1.25cqw)", fontWeight: 900 }}>{say(UI.here, lang)}</Box>}
                </Box>
              </ButtonBase>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

interface RoadMapProps {
  stations: Station[];
  lang: Lang;
  /** The stop the half-made bill is at, when that is known. */
  now: number | null;
  onOpen: (lesson: string) => void;
}

export function RoadMap({ tall, ...props }: RoadMapProps & { tall: boolean }) {
  return <Scene {...props} tall={tall} />;
}
