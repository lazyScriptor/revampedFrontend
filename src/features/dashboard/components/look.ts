import { TONE } from "@/app/tones";

// Colours with a fixed meaning. Brand colour always comes from the theme ("primary.main").
export const C = {
  in: TONE.good,
  inSoft: TONE.goodSoft,
  out: TONE.bad,
  outSoft: TONE.badSoft,
  warn: TONE.warn,
  warnFill: "#F59E0B",
  warnSoft: TONE.warnSoft,
  grey: TONE.grey,
  greySoft: TONE.greySoft,
  soft: TONE.soft,
  line: TONE.line,
} as const;

export const nums = { fontVariantNumeric: "tabular-nums" } as const;
