// A real photo of the screen with numbers on it. Press a number and that part lights up.
import { useState } from "react";
import { Box, ButtonBase } from "@mui/material";
import { usePlanChecker } from "@/features/plan/usePlan";
import shots from "./shots.json";
import { Words } from "./words";
import type { Lang, Step } from "./types";

type Mark = [left: number, top: number, width: number, height: number];
export interface ShotInfo { w: number; h: number; marks: (Mark | null)[] }
export const SHOTS = shots as unknown as Record<Lang, Record<string, ShotInfo>>;

const INK = "#0F172A";
const badge = { width: 28, height: 28, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 16, fontWeight: 900, fontVariantNumeric: "tabular-nums", flexShrink: 0 } as const;

interface ShotProps {
  name: string;
  lang: Lang;
  alt: string;
  steps?: { n: number; mark?: number }[];
  active?: number | null;
  onPick?: (n: number) => void;
  /** No frame around it. */
  bare?: boolean;
}

export function Shot({ name, lang, alt, steps = [], active = null, onPick, bare }: ShotProps) {
  const info = SHOTS[lang][name];
  // Small parts of the screen are shown bigger than life, tall ones are kept on the page.
  const grow = info.w < 420 ? 1.3 : 1;
  const width = Math.min(info.w * grow, (620 * info.w) / info.h);
  const boxes = steps.flatMap(({ n, mark }) => (mark && info.marks[mark - 1] ? [{ n, box: info.marks[mark - 1]! }] : []));
  // The numbers sit in a margin left of their box, so they don't cover its first word.
  const gutter = boxes.length ? 34 : 0;
  // Small boxes at the right edge get theirs on the other side.
  const onRight = (b: Mark) => b[0] > 55 && b[2] < 36;
  // Two boxes starting at the same corner: the second number goes to the right too.
  const toRight = (b: Mark, i: number) => onRight(b) || boxes.slice(0, i).some((o) => Math.abs(o.box[0] - b[0]) < 7 && Math.abs(o.box[1] - b[1]) < 6);
  const rightGutter = boxes.some(({ box }, i) => toRight(box, i) && box[0] + box[2] > 88) ? 34 : 0;
  return (
    <Box sx={{ width: "100%", maxWidth: Math.round(width) + gutter + rightGutter, mx: bare ? 0 : "auto" }}>
      <Box sx={{ borderRadius: "20px", overflow: "hidden", lineHeight: 0, pl: `${gutter}px`, pr: `${rightGutter}px`, bgcolor: gutter ? "surface.muted" : undefined, ...(!bare && { border: "2px solid", borderColor: "divider" }) }}>
        <Box sx={{ position: "relative" }}>
        <img src={`/learn/${lang}/${name}.webp`} alt={alt} width={info.w} height={info.h} loading="lazy" style={{ width: "100%", height: "auto", display: "block", borderRadius: gutter ? 14 : 0 }} />
        {boxes.map(({ n, box }, i) => {
          const taken = toRight(box, i);
          const on = active === n;
          return (
            <Box key={n} sx={{ position: "absolute", left: `${box[0]}%`, top: `${box[1]}%`, width: `${box[2]}%`, height: `${box[3]}%`, borderRadius: "10px", pointerEvents: "none", border: on ? "4px solid #F5A800" : `2.5px dashed ${INK}`, boxShadow: on ? "0 0 0 2000px rgba(15,23,42,.62)" : "0 0 0 1.5px rgba(255,255,255,.85)", zIndex: on ? 2 : 1, transition: "box-shadow .2s" }}>
              <ButtonBase
                aria-hidden
                tabIndex={-1}
                onClick={() => onPick?.(n)}
                sx={{ ...badge, pointerEvents: "auto", position: "absolute", ...(taken ? { right: -31 } : { left: -31 }), top: -3, bgcolor: on ? "#F5A800" : INK, color: on ? INK : "#fff", border: "2px solid #fff", lineHeight: 1 }}
              >
                {n}
              </ButtonBase>
            </Box>
          );
        })}
        </Box>
      </Box>
    </Box>
  );
}

export function PictureLesson({ shot, steps = [], lang, alt }: { shot: string; steps?: Step[]; lang: Lang; alt: string }) {
  const allowed = usePlanChecker();
  const [active, setActive] = useState<number | null>(null);
  const shown = steps.filter((s) => !s.feature || allowed(s.feature)).map((s, i) => ({ ...s, n: i + 1 }));
  const pick = (n: number) => setActive((a) => (a === n ? null : n));
  const wide = SHOTS[lang][shot].w > 560;
  const numbered = shown.some((s) => s.mark);
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: wide ? "minmax(0, 1fr)" : "minmax(0, 1.05fr) minmax(0, 1fr)" }, gap: { xs: "14px", md: "24px" }, alignItems: "center" }}>
      <Shot name={shot} lang={lang} alt={alt} steps={shown} active={active} onPick={pick} />
      <Box component="ol" sx={{ m: 0, p: 0, listStyle: "none", display: "grid", gap: "8px", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: wide && shown.length > 1 ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)" } }}>
        {shown.map((s) => {
          const on = active === s.n;
          const body = (
            <>
              {numbered && <Box component="span" sx={{ ...badge, bgcolor: on ? "primary.main" : "text.primary", color: on ? "primary.contrastText" : "background.paper" }}>{s.n}</Box>}
              <Box component="span" sx={{ flex: 1, minWidth: 0 }}><Words text={s.text} lang={lang} /></Box>
            </>
          );
          const look = { width: "100%", justifyContent: "flex-start", textAlign: "left", gap: "12px", p: "10px 12px", borderRadius: "14px", border: "2px solid", borderColor: on ? "primary.main" : "divider", fontSize: 17.5, fontWeight: 600, lineHeight: 1.6, color: "text.primary" } as const;
          return (
            <Box component="li" key={s.n} sx={{ display: "flex" }}>
              {s.mark ? (
                <ButtonBase focusRipple aria-pressed={on} data-testid={`learn-step-${s.n}`} onClick={() => pick(s.n)} sx={{ ...look, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" } }}>{body}</ButtonBase>
              ) : (
                <Box sx={{ ...look, display: "flex", alignItems: "center" }}>{body}</Box>
              )}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
