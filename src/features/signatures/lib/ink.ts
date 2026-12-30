// The signature as lines, not as a picture. That lets the pad be drawn again when its size changes,
// and lets the app send only the signature itself: a few kilobytes instead of a whole phone screen,
// which was slow on a phone line and sometimes too big for the server to take.

export interface Point {
  x: number;
  y: number;
}
export type Line = Point[];

/** Less ink than this (in pixels on the pad) is a finger resting on it, not a signature. */
const MIN_INK_PX = 12;
const PALM_INK_PX = 4;
const PALM_FAR_PX = 40;
const MARGIN_PX = 10;
const MAX_WIDTH = 900;
const MAX_HEIGHT = 420;
const MAX_ENLARGE = 2;

export const inkLength = (lines: Line[]) =>
  lines.reduce((sum, line) => sum + line.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - line[i].x, p.y - line[i].y), 0), 0);

export const isBlank = (lines: Line[]) => inkLength(lines) < MIN_INK_PX;

const boxOf = (lines: Line[]) => {
  const xs = lines.flatMap((l) => l.map((p) => p.x));
  const ys = lines.flatMap((l) => l.map((p) => p.y));
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
};

/** Without the marks a resting palm leaves far away from the writing. The dot on an "i" stays. */
export const withoutPalmMarks = (lines: Line[]): Line[] => {
  const written = lines.filter((l) => inkLength([l]) >= PALM_INK_PX);
  if (!written.length || written.length === lines.length) return lines;
  const box = boxOf(written);
  const near = (p: Point) => p.x > box.left - PALM_FAR_PX && p.x < box.right + PALM_FAR_PX && p.y > box.top - PALM_FAR_PX && p.y < box.bottom + PALM_FAR_PX;
  return lines.filter((l) => inkLength([l]) >= PALM_INK_PX || near(l[0]));
};

/** The same drawing fitted into a pad of another size, in the middle. */
export const fitLines = (lines: Line[], from: { w: number; h: number }, to: { w: number; h: number }): Line[] => {
  if (!from.w || !from.h) return lines;
  const scale = Math.min(to.w / from.w, to.h / from.h);
  const dx = (to.w - from.w * scale) / 2;
  const dy = (to.h - from.h * scale) / 2;
  return lines.map((line) => line.map((p) => ({ x: p.x * scale + dx, y: p.y * scale + dy })));
};

/** Which part of the pad has ink, and how big the picture of it should be. */
export const pictureOf = (lines: Line[]) => {
  const box = boxOf(lines);
  const x = box.left - MARGIN_PX;
  const y = box.top - MARGIN_PX;
  const w = box.right + MARGIN_PX - x;
  const h = box.bottom + MARGIN_PX - y;
  const scale = Math.min(MAX_ENLARGE, MAX_WIDTH / w, MAX_HEIGHT / h);
  return { x, y, scale, width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
};

export interface Pen {
  color: string;
  width: number;
}

export const drawLines = (ctx: CanvasRenderingContext2D, lines: Line[], pen: Pen) => {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = pen.color;
  ctx.lineWidth = pen.width;
  for (const line of lines) {
    if (!line.length) continue;
    ctx.beginPath();
    ctx.moveTo(line[0].x, line[0].y);
    // A dot (as on an "i") is a line of no length; the round ends make it show.
    for (const p of line.length > 1 ? line.slice(1) : line) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
};
