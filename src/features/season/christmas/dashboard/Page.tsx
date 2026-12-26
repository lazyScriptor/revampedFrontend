import { memo, useState } from "react";
import { Box, ButtonBase } from "@mui/material";
import { useTheme, type SxProps, type Theme } from "@mui/material/styles";
import { useTranslation } from "react-i18next";
import { Falling, svgUrl } from "../../parts/Falling";
import { LorryBody, LorrySide } from "../lorry/art";
import { FooterHills, Gift, Ornament, Snowman } from "./art";

export const pageSx: SxProps<Theme> = { background: (t) => (t.palette.mode === "dark" ? t.palette.background.default : "linear-gradient(#dfe9f5, #edf3fa 45%, #e3ecf6)") };

const crystal = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})" stroke="#fff" stroke-width="1.5" stroke-linecap="round" fill="none">${[0, 60, 120].map((a) => `<path transform="rotate(${a})" d="M0-9V9M-3-7L0-4 3-7M-3 7L0 4 3 7"/>`).join("")}</g>`;
const SNOW = [
  { image: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320">${crystal(50, 60, 1)}${crystal(210, 170, 0.8)}${crystal(120, 270, 0.9)}</svg>`), size: 320, seconds: 34 },
  { image: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" fill="#fff"><circle cx="30" cy="40" r="3"/><circle cx="160" cy="20" r="2.5"/><circle cx="95" cy="130" r="3"/><circle cx="210" cy="180" r="2.6"/><circle cx="60" cy="215" r="2.4"/></svg>`), size: 240, seconds: 22, opacity: 0.9 },
];
/** Snow between and beside the cards, never over the numbers. */
export const Backdrop = memo(function Backdrop() {
  return <Falling layers={SNOW} />;
});

// Snow lying along the top of a card: one picture repeated, so it fits any width.
const drift = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="16"><path d="M0 5Q22 0 45 3T90 3T135 2T180 5V9Q172 9 168 11T156 10Q148 8 142 11T128 14T114 9Q102 8 96 10T80 12T64 9Q52 8 46 12T30 13T16 9Q8 8 0 9Z" fill="#fff"/><path d="M180 9Q172 9 168 11T156 10Q148 8 142 11T128 14T114 9Q102 8 96 10T80 12T64 9Q52 8 46 12T30 13T16 9Q8 8 0 9" fill="none" stroke="#bfd3e8"/></svg>`,
);

/** Snow and a small ornament. Point at the card: the ornament swings and a little snow comes down. */
export const CardTrim = memo(function CardTrim({ index }: { index: number }) {
  return (
    <Box
      aria-hidden="true"
      data-testid="season-card"
      sx={{
        position: "absolute", inset: 0, pointerEvents: "none",
        "@keyframes xmasSwing": { "0%, 100%": { transform: "rotate(0)" }, "20%": { transform: "rotate(16deg)" }, "45%": { transform: "rotate(-12deg)" }, "70%": { transform: "rotate(7deg)" } },
        "@keyframes xmasShake": { "0%": { opacity: 0, transform: "translateY(0)" }, "15%": { opacity: 1 }, "100%": { opacity: 0, transform: "translateY(46px)" } },
        "@media (hover: hover) and (prefers-reduced-motion: no-preference)": {
          ":hover > & .swing": { animation: "xmasSwing .9s ease-in-out" },
          ":hover > & .flake": { animation: "xmasShake 1s ease-in both" },
        },
      }}
    >
      <Box sx={{ position: "absolute", top: -10, left: 14, right: 12, height: 16, borderRadius: "8px", backgroundImage: drift, backgroundPositionX: `${-(index % 5) * 37}px` }} />
      {[18, 43, 61, 84].map((left, i) => (
        <Box key={left} className="flake" sx={{ position: "absolute", top: 6, left: `${left}%`, width: 5, height: 5, borderRadius: "50%", bgcolor: "#a9c6e4", opacity: 0, animationDelay: `${i * 90}ms !important` }} />
      ))}
      <Box className="swing" sx={{ position: "absolute", top: -15, left: -8, width: 32, height: 26, transformOrigin: "50% 0" }}><Ornament index={index} /></Box>
    </Box>
  );
});

const DRIVE = 5200;
/** The end of the page. Press the snowman: he lifts his hat and the lorry of presents drives by. */
export function FooterScene() {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const [go, setGo] = useState(0);
  return (
    <Box
      data-testid="season-footer"
      sx={{
        position: "relative", height: 130, mt: 3, borderRadius: "16px", overflow: "hidden", contain: "strict",
        "@keyframes xmasRide": { from: { transform: "translate3d(-150px, 0, 0)" }, to: { transform: "translate3d(100%, 0, 0)" } },
        "@keyframes xmasRoll": { to: { transform: "rotate(360deg)" } },
        "@keyframes xmasHat": { "0%, 100%": { transform: "none" }, "20%, 75%": { transform: "translateY(-7px) rotate(-22deg)" } },
        "@keyframes xmasArm": { "0%, 100%": { transform: "none" }, "20%, 60%": { transform: "rotate(-26deg)" }, "40%, 80%": { transform: "rotate(8deg)" } },
        "@media (prefers-reduced-motion: reduce)": { "& *": { animation: "none !important" } },
      }}
    >
      <FooterHills />
      {go > 0 && (
        <Box key={go} aria-hidden="true" sx={{ position: "absolute", left: 0, bottom: 14, width: "100%", transform: "translate3d(-150px, 0, 0)", animation: `xmasRide ${DRIVE}ms cubic-bezier(.35, .1, .65, .9) forwards`, "& .xmas-wheel": { animation: `xmasRoll .5s linear ${DRIVE / 500}` } }}>
          <Box sx={{ position: "relative", width: 140, height: 59 }}>
            <LorryBody colour={palette.primary.main} />
            <Box sx={{ position: "absolute", left: 10, bottom: 26, display: "flex", gap: "3px", "& > span": { width: 24, height: 27 } }}>
              {["#d42f2f", "#2f9e6a", "#3f78c2"].map((colour) => <span key={colour}><Gift colour={colour} /></span>)}
            </Box>
            <LorrySide />
          </Box>
        </Box>
      )}
      <ButtonBase
        onClick={() => setGo((n) => n + 1)}
        aria-label={t("season.christmas.snowman")}
        title={t("season.christmas.snowman")}
        sx={{ position: "absolute", left: "50%", bottom: 10, ml: "-34px", width: 68, height: 94, borderRadius: "14px", transition: "transform .2s", "&:hover": { transform: "translateY(-2px)" }, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" } }}
      >
        <Box key={go} component="span" sx={{ width: 60, height: 84, ...(go ? { "& .xmas-hat": { animation: "xmasHat 1.8s ease-in-out" }, "& .xmas-arm": { animation: "xmasArm 1.8s ease-in-out" } } : {}) }}>
          <Snowman />
        </Box>
      </ButtonBase>
    </Box>
  );
}
