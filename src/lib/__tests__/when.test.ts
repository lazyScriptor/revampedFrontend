import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isFutureWhen, isNowWhen, whenMoment } from "../dates";

describe("a picked day and time", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2027, 0, 2, 0, 30));
  });
  afterEach(() => vi.useRealTimers());

  it("nothing picked is now, also just after midnight", () => {
    expect(isNowWhen("2027-01-02")).toBe(true);
    expect(isFutureWhen("2027-01-02")).toBe(false);
    expect(whenMoment("2027-01-02").getTime()).toBe(Date.now());
  });
  it("keeps the picked day and time", () => {
    expect(whenMoment("2027-01-01", "15:45")).toEqual(new Date(2027, 0, 1, 15, 45));
    expect(isNowWhen("2027-01-02", "00:10")).toBe(false);
  });
  it("later than now is the future, this minute is not", () => {
    expect(isFutureWhen("2027-01-02", "00:30")).toBe(false);
    expect(isFutureWhen("2027-01-02", "00:45")).toBe(true);
    expect(isFutureWhen("2027-01-03")).toBe(true);
  });
});
