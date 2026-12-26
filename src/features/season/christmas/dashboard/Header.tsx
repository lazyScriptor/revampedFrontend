import { memo, useEffect, useState } from "react";
import { Box, ButtonBase } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import { useTranslation } from "react-i18next";
import { create } from "zustand";
import { todayLocalStr } from "@/lib/dates";
import { Falling, svgUrl } from "../../parts/Falling";
import { greeting } from "../greeting";
import { Gift, Sleigh } from "./art";

const FLIGHT = 6500;
const useFlight = create<{ id: number; fly: () => void }>((set) => ({ id: 0, fly: () => set((s) => ({ id: s.id + 1 })) }));

/** White words on the night sky; the controls keep their own white background, so they read as always. */
export const headerSx: SxProps<Theme> = {
  position: "relative",
  isolation: "isolate",
  // The greeting needs room beside the name, so the filters keep their own row a little longer.
  gridTemplateColumns: { xs: "minmax(0, 1fr) auto", xl: "minmax(0, 1fr) auto auto" },
  gridTemplateAreas: { xs: '"name button" "filters filters"', xl: '"name filters button"' },
  pt: "24px",
  pb: "14px",
  border: 0,
  bgcolor: "#14284b",
  "& > [data-part=name], & > [data-part=name] .MuiTypography-root": { color: "#fff", textShadow: "0 0 3px #081327, 0 0 7px #081327" },
  "& > [data-part=filters] > div": { bgcolor: "background.paper", borderRadius: "14px" },
  "& > .MuiButton-outlined, & > .MuiButton-outlined:hover": { bgcolor: "background.paper", borderColor: "background.paper" },
};

const flakes = (dots: number[][]) =>
  svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" fill="#fff">${dots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</svg>`);
const SNOW = [
  { image: flakes([[20, 30, 1.7], [95, 82, 1.5], [150, 14, 1.8], [58, 140, 1.6], [130, 158, 1.4]]), size: 180, seconds: 13, opacity: 0.85 },
  { image: flakes([[34, 96, 1.3], [112, 40, 1.2], [168, 120, 1.3], [76, 10, 1.2], [8, 160, 1.1]]), size: 150, seconds: 19, opacity: 0.55 },
];

// The string of lights: the wire, and one picture per colour so that each colour can fade by itself.
const TILE = 200;
const wire = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="26"><path d="M0 1Q50 17 100 1Q150 17 200 1" fill="none" stroke="#081327" stroke-width="1.5"/></svg>`);
const bulbs = (colour: string, xs: number[]) =>
  svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="26"><defs><radialGradient id="g"><stop offset="0" stop-color="${colour}" stop-opacity=".6"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient></defs>${xs
      .map((x) => {
        const p = (x % 100) / 100;
        const y = 1 + 32 * p * (1 - p);
        return `<circle cx="${x}" cy="${y + 5}" r="9" fill="url(#g)"/><rect x="${x - 1.4}" y="${y - 0.5}" width="2.8" height="3" fill="#081327"/><ellipse cx="${x}" cy="${y + 5.6}" rx="2.7" ry="3.8" fill="${colour}"/>`;
      })
      .join("")}</svg>`,
  );
const LIGHTS = [
  bulbs("#ffd166", [12, 112]),
  bulbs("#ff7b72", [37, 137]),
  bulbs("#7be0a0", [62, 162]),
  bulbs("#8fd0ff", [87, 187]),
];

function Hills() {
  const pine = "M0-46L10-28H5L14-13H7L18 0H-18L-7-13H-14L-5-28H-10Z";
  return (
    <svg viewBox="0 0 1200 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
      <path d="M0 62Q160 34 330 58T660 52T960 58T1200 46V90H0Z" fill="#1d3a68" />
      <path d="M0 76Q200 54 420 72T820 68T1200 70V90H0Z" fill="#24477c" />
      {[[388, 77, 0.7], [418, 78, 1.1], [448, 78, 0.8], [488, 77, 0.6], [560, 76, 1], [592, 77, 0.65], [676, 76, 0.85], [722, 77, 1.15], [760, 77, 0.7]].map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d={pine} fill="#0f2445" />
          <path d="M0-46L6-35Q0-32-6-35ZM-14-13L-8-22Q0-16 8-22L14-13Q0-8-14-13Z" fill="#dbe8f7" opacity=".75" />
        </g>
      ))}
      <path d="M0 84Q150 77 300 82T600 81T900 82T1200 80V90H0Z" fill="#fff" />
    </svg>
  );
}

function Moon() {
  return (
    <Box
      sx={{
        display: { xs: "none", md: "block" }, position: "absolute", left: "44%", top: 24, width: 24, height: 24, borderRadius: "50%", bgcolor: "#fff4d6",
        boxShadow: "0 0 22px 8px rgba(255, 240, 200, .22), inset -4px -3px 0 rgba(222, 200, 150, .45)",
      }}
    />
  );
}

/** Santa flies over, and lets three presents fall. */
function Flight() {
  return (
    <>
      <Box sx={{ position: "absolute", top: 26, left: 0, width: "100%", animation: `xmasFly ${FLIGHT}ms linear forwards`, "@keyframes xmasFly": { from: { transform: "translate3d(-190px, 10px, 0)" }, "50%": { transform: "translate3d(calc(50% - 95px), -7px, 0)" }, to: { transform: "translate3d(100%, 6px, 0)" } } }}>
        <Box sx={{ width: 180, height: 44 }}><Sleigh /></Box>
      </Box>
      {[24, 45, 66].map((left, i) => (
        <Box
          key={left}
          sx={{
            position: "absolute", left: `${left}%`, top: 48, width: 15, height: 17, opacity: 0,
            animation: `xmasGift 1.5s ease-in ${(FLIGHT * left) / 100 - 250}ms forwards`,
            "@keyframes xmasGift": { "0%": { opacity: 0, transform: "translateY(0)" }, "10%": { opacity: 1 }, "85%": { opacity: 1, transform: "translateY(26px) rotate(24deg)" }, "100%": { opacity: 0, transform: "translateY(28px) rotate(24deg)" } },
          }}
        >
          <Gift colour={["#d42f2f", "#2f9e6a", "#e8a33d"][i]} />
        </Box>
      ))}
    </>
  );
}

export const HeaderScene = memo(function HeaderScene() {
  const id = useFlight((s) => s.id);
  const [landed, setLanded] = useState(id);
  const flying = id !== landed;

  // Once by itself, the first time the dashboard opens.
  useEffect(() => {
    const wait = setTimeout(() => useFlight.getState().id === 0 && useFlight.getState().fly(), 1200);
    return () => clearTimeout(wait);
  }, []);
  useEffect(() => {
    if (!flying) return;
    const wait = setTimeout(() => setLanded(id), FLIGHT + 100);
    return () => clearTimeout(wait);
  }, [flying, id]);

  return (
    <Box
      aria-hidden="true"
      data-testid="season-header"
      data-flying={flying}
      sx={{
        position: "absolute", inset: 0, zIndex: -1, overflow: "hidden", pointerEvents: "none", contain: "strict",
        background: "linear-gradient(#0f1f3d, #1b3564 60%, #2c5288)",
        "@media (prefers-reduced-motion: reduce)": { "& *": { animation: "none !important" } },
      }}
    >
      <Moon />
      <Hills />
      <Falling layers={SNOW} />
      {flying && <Flight key={id} />}
      {[wire, ...LIGHTS].map((image, i) => (
        <Box
          key={i}
          sx={{
            position: "absolute", inset: "0 0 auto 0", height: 26, backgroundImage: image, backgroundRepeat: "repeat-x", backgroundSize: `${TILE}px 26px`,
            // While Santa passes, the lights dance.
            ...(i ? { animation: `xmasTwinkle ${flying ? 0.6 : 3.6}s ease-in-out ${-i * (flying ? 0.15 : 0.9)}s infinite`, "@keyframes xmasTwinkle": { "0%, 100%": { opacity: 1 }, "50%": { opacity: 0.35 } } } : {}),
          }}
        />
      ))}
    </Box>
  );
});

export function HeaderNote() {
  const { t } = useTranslation();
  const fly = useFlight((s) => s.fly);
  const { key, count, year } = greeting(todayLocalStr());
  const words = key === "daysLeft" ? t("season.christmas.daysLeft", { count }) : key === "merry" ? t("season.christmas.merry") : t("season.christmas.newYear", { year });
  return (
    <ButtonBase
      onClick={fly}
      aria-label={`${words}. ${t("season.christmas.callSanta")}`}
      title={t("season.christmas.callSanta")}
      sx={{
        flexShrink: 0, minHeight: 44, minWidth: 44, px: { xs: "10px", sm: "14px" }, gap: "8px", borderRadius: "22px",
        color: "#fff", bgcolor: "rgba(255, 255, 255, .13)", border: "1px solid rgba(255, 255, 255, .3)",
        fontSize: 14, fontWeight: 700, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums",
        transition: "background-color .2s", "&:hover": { bgcolor: "rgba(255, 255, 255, .22)" },
        "&.Mui-focusVisible": { outline: "3px solid #ffd166", outlineOffset: "2px" },
        "& .gift": { width: 18, height: 21, transition: "transform .25s" },
        "&:hover .gift": { transform: "translateY(-2px) rotate(-10deg) scale(1.12)" },
      }}
    >
      <Box component="span" className="gift" aria-hidden="true"><Gift colour="#d42f2f" /></Box>
      <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>{words}</Box>
    </ButtonBase>
  );
}
