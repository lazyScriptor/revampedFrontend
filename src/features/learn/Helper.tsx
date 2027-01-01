// The cartoon shop helper who talks the reader through each page.
import { Box } from "@mui/material";
import type { ReactNode } from "react";
import type { Pose } from "./types";

const SKIN = "#C68642";
const DARK = "#3B2314";
const HAT = "#F5A800";
const SHIRT = "#0F766E";
const VEST = "#F97316";

const ARMS: Record<Pose, ReactNode> = {
  happy: (
    <>
      <path d="M34 104 Q14 92 16 66" />
      <path d="M86 104 Q106 92 104 66" />
    </>
  ),
  point: (
    <>
      <path d="M34 104 Q20 116 28 132" />
      <path d="M86 102 Q102 98 114 84" />
    </>
  ),
  think: (
    <>
      <path d="M34 104 Q20 118 34 130" />
      <path d="M86 104 Q100 112 76 84" />
    </>
  ),
  stop: (
    <>
      <path d="M34 104 Q20 118 28 132" />
      <path d="M86 104 Q104 98 102 70" />
    </>
  ),
};
const HANDS: Record<Pose, [number, number][]> = {
  happy: [[16, 62], [104, 62]],
  point: [[29, 134], [115, 82]],
  think: [[36, 131], [74, 82]],
  stop: [[29, 134], [102, 64]],
};

export function HelperPicture({ pose, size = 120 }: { pose: Pose; size?: number }) {
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 128 160" aria-hidden="true" style={{ flexShrink: 0, display: "block" }}>
      <ellipse cx="60" cy="154" rx="38" ry="5" fill="#000" opacity=".12" />
      <rect x="42" y="126" width="15" height="26" rx="6" fill="#334155" />
      <rect x="63" y="126" width="15" height="26" rx="6" fill="#334155" />
      <g fill="none" stroke={SHIRT} strokeWidth="13" strokeLinecap="round">{ARMS[pose]}</g>
      <path d="M32 134 V104 Q32 90 46 90 H74 Q88 90 88 104 V134 Q60 140 32 134Z" fill={SHIRT} />
      <path d="M36 135 V102 Q36 91 48 90 L56 135Z M84 135 V102 Q84 91 72 90 L64 135Z" fill={VEST} />
      <path d="M37 116 H52 M68 116 H83" stroke="#FEF3C7" strokeWidth="5" />
      <rect x="52" y="80" width="16" height="14" rx="6" fill="#A66A2C" />
      {HANDS[pose].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" fill={SKIN} />)}
      {pose === "point" && <path d="M117 80 L126 71" stroke={SKIN} strokeWidth="6" strokeLinecap="round" />}
      {pose === "stop" && <path d="M96 62 V50 M101 61 V46 M106 62 V48 M111 65 V54" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />}
      {/* face */}
      <circle cx="33" cy="58" r="6" fill={SKIN} /><circle cx="87" cy="58" r="6" fill={SKIN} />
      <ellipse cx="60" cy="56" rx="27" ry="29" fill={SKIN} />
      <circle cx="49" cy="57" r="6" fill="#fff" /><circle cx="71" cy="57" r="6" fill="#fff" />
      <circle cx={pose === "think" ? 51 : pose === "point" ? 51.5 : 49.5} cy={pose === "think" ? 54.5 : 58} r="3.2" fill={DARK} />
      <circle cx={pose === "think" ? 73 : pose === "point" ? 73.5 : 71.5} cy={pose === "think" ? 54.5 : 58} r="3.2" fill={DARK} />
      <g fill="none" stroke={DARK} strokeWidth="2.6" strokeLinecap="round">
        {pose === "stop" ? <path d="M43 47 L54 49 M77 47 L66 49" /> : pose === "think" ? <path d="M43 46 Q49 42 54 46 M66 43 Q71 39 77 43" /> : <path d="M43 47 Q49 43 54 47 M66 47 Q71 43 77 47" />}
        {pose === "stop" ? <path d="M52 74 H68" /> : pose === "think" ? <path d="M54 74 Q60 71 66 74" /> : null}
      </g>
      {(pose === "happy" || pose === "point") && <path d="M48 69 Q60 84 72 69Z" fill="#fff" stroke={DARK} strokeWidth="2" strokeLinejoin="round" />}
      <circle cx="41" cy="67" r="4" fill="#E2725B" opacity=".45" /><circle cx="79" cy="67" r="4" fill="#E2725B" opacity=".45" />
      {/* hard hat */}
      <path d="M32 40 Q32 12 60 12 Q88 12 88 40Z" fill={HAT} />
      <path d="M53 12 Q60 8 67 12 L66 38 H54Z" fill="#FFC93C" />
      <rect x="26" y="37" width="68" height="8" rx="4" fill="#D98E00" />
    </svg>
  );
}

/** The helper with a speech bubble. */
export function HelperSays({ pose, children, size = 104 }: { pose: Pose; children: ReactNode; size?: number }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: { xs: "10px", sm: "18px" } }}>
      <Box sx={{ width: { xs: 76, sm: size }, flexShrink: 0, "& svg": { width: "100%", height: "auto" } }}>
        <HelperPicture pose={pose} size={size} />
      </Box>
      <Box
        sx={{
          position: "relative", flex: 1, minWidth: 0, maxWidth: 680, p: { xs: "12px 14px", sm: "16px 20px" }, borderRadius: "20px",
          bgcolor: "surface.muted", color: "text.primary", fontSize: { xs: 17, sm: 20 }, fontWeight: 700, lineHeight: 1.55,
          "&::before": { content: '""', position: "absolute", left: -10, top: "calc(50% - 10px)", borderWidth: "10px 12px 10px 0", borderStyle: "solid", borderColor: "transparent", borderRightColor: "surface.muted" },
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
