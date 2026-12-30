import { describe, expect, it } from "vitest";
import { fitLines, isBlank, pictureOf, withoutPalmMarks, type Line } from "../lib/ink";

const written: Line = [{ x: 200, y: 100 }, { x: 420, y: 160 }, { x: 600, y: 110 }];

describe("the drawn signature", () => {
  it("is blank until something is really written", () => {
    expect(isBlank([])).toBe(true);
    expect(isBlank([[{ x: 10, y: 10 }]])).toBe(true);
    expect(isBlank([[{ x: 10, y: 10 }, { x: 13, y: 12 }]])).toBe(true);
    expect(isBlank([written])).toBe(false);
  });

  it("is sent as a small picture of the signature alone", () => {
    const pic = pictureOf([written]);
    expect(pic).toMatchObject({ x: 190, y: 90 });
    expect(pic.width / pic.height).toBeCloseTo(420 / 80, 1);
    // A huge pad (a phone showing the desktop site) still gives a small picture.
    const huge = pictureOf([[{ x: 0, y: 0 }, { x: 4000, y: 1900 }]]);
    expect(huge.width).toBeLessThanOrEqual(900);
    expect(huge.height).toBeLessThanOrEqual(420);
  });

  it("keeps the signature, in the middle, when the pad changes size", () => {
    const [line] = fitLines([written], { w: 800, h: 300 }, { w: 400, h: 300 });
    expect(line).toEqual([{ x: 100, y: 125 }, { x: 210, y: 155 }, { x: 300, y: 130 }]);
  });

  it("forgets marks of a resting palm but keeps the dot on an i", () => {
    const dot: Line = [{ x: 300, y: 80 }];
    const palm: Line = [{ x: 780, y: 290 }, { x: 781, y: 291 }];
    expect(withoutPalmMarks([written, dot, palm])).toEqual([written, dot]);
  });
});
