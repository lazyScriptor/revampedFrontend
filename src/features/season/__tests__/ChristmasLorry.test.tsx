import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChristmasLorry } from "../christmas/lorry/ChristmasLorry";
import { MAX_WAITING, nextTrips, onLorry, type LorryItem } from "../christmas/lorry/loadingQueue";

const item = (key: string, qty = 1): LorryItem => ({ key, equipmentId: 1, name: key, qty });
const a = item("a");

describe("Santa's trips", () => {
  it("makes one trip for what was added, however many", () => {
    expect(nextTrips([], [a], [item("a", 4), item("b")], 7)).toEqual([{ id: 7, key: "a", n: 3 }, { id: 8, key: "b", n: 1 }]);
  });
  it("drops the trip of a machine taken off the bill", () => {
    expect(nextTrips([{ id: 1, key: "a", n: 1 }], [a], [], 2)).toEqual([]);
    expect(nextTrips([{ id: 1, key: "a", n: 2 }], [item("a", 2)], [a], 2)).toEqual([]);
  });
  it("never has more than a few waiting, and keeps the one being carried", () => {
    let trips = nextTrips([], [], [a], 1);
    let before = [a];
    for (let i = 0; i < 6; i++) {
      const after = [...before, item(`x${i}`)];
      trips = nextTrips(trips, before, after, 10 + i);
      before = after;
    }
    expect(trips.map((t) => t.key)).toEqual(["a", "x4", "x5"]);
    expect(trips).toHaveLength(MAX_WAITING);
    // the rest are already on the lorry
    expect(onLorry(before, trips).map((i) => i.key)).toEqual(["x0", "x1", "x2", "x3"]);
  });
});

describe("ChristmasLorry", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const run = (ms: number) => { for (let i = 0; i < ms; i += 50) act(() => void vi.advanceTimersByTime(50)); };
  const phase = () => screen.getByTestId("christmas-lorry").dataset.phase;
  const loaded = () => screen.queryAllByTestId("lorry-item").length;

  it("puts a machine on the lorry after Santa has thrown it", () => {
    const { rerender } = render(<ChristmasLorry items={[]} />);
    expect(phase()).toBe("idle");
    rerender(<ChristmasLorry items={[a]} />);
    run(300);
    expect([phase(), loaded()]).toEqual(["carry", 0]);
    run(2000);
    expect([phase(), loaded()]).toEqual(["idle", 1]);
  });

  it("goes back empty-handed when the machine is removed on the way", () => {
    const none: LorryItem[] = [];
    const { rerender } = render(<ChristmasLorry items={none} />);
    rerender(<ChristmasLorry items={[a]} />);
    run(300);
    rerender(<ChristmasLorry items={none} />);
    run(1500);
    expect([phase(), loaded()]).toEqual(["idle", 0]);
  });

  it("drives off when the bill is given, not when it is cleared by hand", () => {
    const none: LorryItem[] = [];
    const load = [a];
    const { rerender } = render(<ChristmasLorry items={load} />);
    run(2500);
    rerender(<ChristmasLorry items={load} isGiving />);
    rerender(<ChristmasLorry items={none} />);
    expect([phase(), loaded()]).toEqual(["leaving", 1]);
    run(1700);
    expect([phase(), loaded()]).toEqual(["idle", 0]);
    rerender(<ChristmasLorry items={load} />);
    run(2500);
    rerender(<ChristmasLorry items={none} />);
    expect(phase()).toBe("idle");
  });

  it("counts what does not fit", () => {
    const { rerender } = render(<ChristmasLorry items={[]} />);
    rerender(<ChristmasLorry items={Array.from({ length: 12 }, (_, i) => item(`m${i}`))} />);
    run(6000);
    expect(loaded()).toBe(7);
    expect(screen.getByTestId("lorry-more")).toHaveTextContent("+5");
  });
});
