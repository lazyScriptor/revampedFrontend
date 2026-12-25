import { Box } from "@mui/material";

// A person or thing without a picture: its first letter on a colour of its own.
const COLOURS = ["#6D3F97", "#8F1D4F", "#8A3A16", "#1F6B80", "#374151", "#4D6B1F"];

/** First letter as people write it: "චින්තක" → "චි", not half a letter. */
export const firstGrapheme = (name: string): string => {
  const text = String(name ?? "").trim();
  const Seg = (Intl as any).Segmenter;
  const first = Seg ? [...new Seg("si", { granularity: "grapheme" }).segment(text)][0]?.segment : [...text][0];
  return (first || "?").toUpperCase();
};

/** The same id (or name) always gets the same colour. */
export const faceColour = (seed: number | string): string => {
  const n = typeof seed === "number" ? Math.abs(Math.trunc(seed)) : [...String(seed)].reduce((s, c) => s + (c.codePointAt(0) || 0), 0);
  return COLOURS[n % COLOURS.length];
};

export function LetterFace({ name, seed, size = 42 }: { name: string; seed?: number | string; size?: number }) {
  return (
    <Box
      component="span"
      aria-hidden="true"
      data-testid="letter-face"
      sx={{
        width: size,
        height: size,
        borderRadius: "11px",
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
        overflow: "hidden",
        bgcolor: faceColour(seed ?? name),
        color: "#fff",
        fontWeight: 800,
        lineHeight: 1,
        fontSize: size * 0.44,
      }}
    >
      {firstGrapheme(name)}
    </Box>
  );
}
