import { describe, expect, it } from "vitest";
import { dayLengthParts, exampleMoments, graceFromDayLength } from "../rentalDay";

describe("length of a rental day", () => {
  it("shows the grace as a whole day length: 2 h grace = 26 hours", () => {
    expect(dayLengthParts(120)).toEqual({ hours: 26, minutes: 0 });
    expect(dayLengthParts(0)).toEqual({ hours: 24, minutes: 0 });
    expect(dayLengthParts(90)).toEqual({ hours: 25, minutes: 30 });
    expect(dayLengthParts(720)).toEqual({ hours: 36, minutes: 0 });
    expect(dayLengthParts(9999)).toEqual({ hours: 36, minutes: 0 });
  });
  it("turns a typed day length back into the grace, only between 24:00 and 36:00", () => {
    expect(graceFromDayLength(26, 0)).toBe(120);
    expect(graceFromDayLength("25", "30")).toBe(90);
    expect(graceFromDayLength(24, 0)).toBe(0);
    expect(graceFromDayLength(36, 0)).toBe(720);
    for (const [h, m] of [[23, 59], [36, 1], [37, 0], [26, 60], [26, -1], [26.5, 0], ["", 0]] as const) expect(graceFromDayLength(h, m)).toBeNull();
  });
  it("the example: out 3 pm, with a 2 hour grace back by 5 pm next day is 1 day", () => {
    expect(exampleMoments(120)).toEqual({ backBy: { dayOffset: 1, minuteOfDay: 17 * 60 }, backLate: { dayOffset: 1, minuteOfDay: 18 * 60 } });
    expect(exampleMoments(0).backBy).toEqual({ dayOffset: 1, minuteOfDay: 15 * 60 });
    // 12 hours of grace runs past midnight into the day after
    expect(exampleMoments(720).backBy).toEqual({ dayOffset: 2, minuteOfDay: 3 * 60 });
  });
});
