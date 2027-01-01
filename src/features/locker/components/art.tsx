import type { ReactNode } from "react";
import { Box } from "@mui/material";
import type { LockerTile } from "../api/locker.api";

// The locker's own pictures. Flat and bold so they read at a glance, even on a small phone.

const Svg = ({ size, children }: { size: number | string; children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" style={{ display: "block", flexShrink: 0 }}>
    {children}
  </svg>
);

/** The drawer itself. */
export const DrawerArt = ({ size = 46 }: { size?: number }) => (
  <Svg size={size}>
    <rect x="4" y="8" width="40" height="33" rx="5" fill="#0F172A" />
    <rect x="9" y="13" width="30" height="8" rx="2" fill="#10B981" />
    <circle cx="24" cy="17" r="2.6" fill="#D1FAE5" />
    <rect x="8" y="24" width="32" height="13" rx="2.5" fill="#F59E0B" />
    <rect x="19" y="28.5" width="10" height="4" rx="2" fill="#0F172A" />
  </Svg>
);

/** Arrow leaving (out) or entering (in) a box; takes the text colour. */
export const DirectionArt = ({ dir, size = 44, hole }: { dir: "OUT" | "IN"; size?: number; hole: string }) => (
  <Svg size={size}>
    <path d="M5 27h38v14a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="currentColor" />
    <rect x="19" y="32" width="10" height="4" rx="2" fill={hole} />
    <path d={dir === "OUT" ? "M24 22V6M16 13l8-8 8 8" : "M24 4v16M16 13l8 8 8-8"} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const PICTURES: Record<string, ReactNode> = {
  home: (
    <>
      <path d="M24 5 3 23h6v18h30V23h6z" fill="#fff" />
      <rect x="19" y="27" width="10" height="14" rx="1" fill="#0F6E84" />
    </>
  ),
  bank: <path d="M24 5 4 16v4h40v-4zM8 23h6v13H8zM21 23h6v13h-6zM34 23h6v13h-6zM4 38h40v5H4z" fill="#fff" />,
  diesel: (
    <>
      <path d="M2 13h26v21H2zM30 19h8l8 8v7H30z" fill="#fff" />
      <path d="M33 22h4l5 5h-9z" fill="#B45309" />
      <circle cx="12" cy="36" r="5.5" fill="#0F172A" stroke="#fff" strokeWidth="2" />
      <circle cx="36" cy="36" r="5.5" fill="#0F172A" stroke="#fff" strokeWidth="2" />
    </>
  ),
  tea: (
    <>
      <path d="M7 20h28v11a10 10 0 0 1-10 10h-8A10 10 0 0 1 7 31z" fill="#fff" />
      <path d="M35 23h3a5 5 0 0 1 0 10h-4" fill="none" stroke="#fff" strokeWidth="3.5" />
      <path d="M15 15c-3-4 3-5 0-9M25 15c-3-4 3-5 0-9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  repair: <path d="M43 13a11 11 0 0 1-14.5 11.5L14 39.500a5 5 0 0 1-7-7L22 18A11 11 0 0 1 34 4l-6 7 2 6 6 2z" fill="#fff" />,
  other: (
    <>
      <circle cx="11" cy="24" r="5" fill="#fff" />
      <circle cx="24" cy="24" r="5" fill="#fff" />
      <circle cx="37" cy="24" r="5" fill="#fff" />
    </>
  ),
  bill: (
    <>
      <path d="M10 4h28v40l-5-4-4.500 4-4.500-4-4.500 4-4.500-4-5 4z" fill="#fff" />
      <path d="M17 14h14M17 22h14M17 30h8" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
};

const FIXED: Record<string, string> = { home: "#0F6E84", bank: "#334155", diesel: "#B45309", tea: "#7C4A21", repair: "#4D6B1F", other: "#64748B" };
// Identity colours, like avatars: each button keeps its own so hands learn it.
const HUES = ["#1D4E89", "#7A3E9D", "#9D174D", "#9A3412", "#3F6212", "#155E75"];

export const tileColour = (tile: Pick<LockerTile, "tile_id" | "system_key">) => (tile.system_key && FIXED[tile.system_key]) || HUES[tile.tile_id % HUES.length];

/** First letter as people write it: "චින්තක" → "චි", not half a letter. */
export const firstLetter = (name: string) => {
  const Seg = (Intl as any).Segmenter;
  const first = Seg ? [...new Seg("si", { granularity: "grapheme" }).segment(name.trim())][0]?.segment : [...name.trim()][0];
  return (first || "?").toUpperCase();
};

type FaceTile = Pick<LockerTile, "tile_id" | "system_key" | "icon" | "photo">;

/** Photo, else picture, else the first letter on the button's colour. Fills its box. */
export const TileFace = ({ tile, name, size }: { tile: FaceTile; name: string; size?: number }) => (
  <Box
    component="span"
    aria-hidden="true"
    sx={{
      display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0,
      width: size ?? "100%", height: size ?? "100%", borderRadius: size ? `${Math.round(size * 0.2)}px` : 0,
      bgcolor: tileColour(tile), color: "#fff", fontWeight: 800, lineHeight: 1, fontSize: size ? size * 0.45 : { xs: 42, md: 50 },
      "& img": { width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" },
    }}
  >
    {tile.photo ? <img src={tile.photo} alt="" /> : tile.icon && PICTURES[tile.icon] ? <Svg size={size ? size * 0.64 : "62%"}>{PICTURES[tile.icon]}</Svg> : firstLetter(name)}
  </Box>
);

/** A place or movement shown with one of the built-in pictures. */
export const PictureFace = ({ picture, size = 38 }: { picture: "home" | "bill" | "bank"; size?: number }) => (
  <Box component="span" aria-hidden="true" sx={{ display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, width: size, height: size, borderRadius: `${Math.round(size * 0.2)}px`, bgcolor: FIXED[picture] || "#475569" }}>
    <Svg size={size * 0.64}>{PICTURES[picture]}</Svg>
  </Box>
);
