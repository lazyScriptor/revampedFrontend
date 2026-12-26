/**
 * Colours with a fixed meaning. The second value is the original colour; a night look (createAppTheme) sets the first.
 * For words, lines and soft backgrounds. Under white words keep a plain dark colour: these become light at night.
 */
export const TONE = {
  good: "var(--gg-good, #047857)",
  goodSoft: "var(--gg-good-soft, #D8F3E6)",
  bad: "var(--gg-bad, #B91C1C)",
  badSoft: "var(--gg-bad-soft, #FBE0DD)",
  warn: "var(--gg-warn, #B45309)",
  warnSoft: "var(--gg-warn-soft, #FEF0CC)",
  grey: "var(--gg-grey, #94A3B8)",
  greySoft: "var(--gg-line, #D5DCE6)",
  soft: "var(--gg-raised, #EEF1F6)",
  line: "var(--gg-line, #E2E7EE)",
} as const;

/** A see-through version of any colour, also of the ones above. */
export const faded = (colour: string, percent: number) => `color-mix(in srgb, ${colour} ${percent}%, transparent)`;
