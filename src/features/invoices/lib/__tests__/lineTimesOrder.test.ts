import { describe, expect, it } from "vitest";
import { iterationsFor, lastBackAt } from "../lineTimes";

describe("handover order", () => {
  it("uses the record number when two handovers were saved in the same second", () => {
    const at = "2026-12-25T10:00:00Z";
    const trace = (trace_id: number, good_qty: number, defective_qty: number) => ({
      trace_id,
      occurred_at: at,
      state_payload: { lines_returned: [{ line_id: 1, good_qty, defective_qty }] },
    });
    const list = iterationsFor(1, [trace(12, 0, 1), trace(11, 1, 0)]);
    expect(list).toEqual([
      { date: at, good: 1, defective: 0 },
      { date: at, good: 0, defective: 1 },
    ]);
    expect(lastBackAt({}, list)).toBe(at);
  });

  it("shows the return day staff chose, not the day it was typed in", () => {
    const typed = "2026-12-25T11:41:00Z";
    const list = [{ date: typed, good: 1, defective: 0 }];
    expect(lastBackAt({ actual_return_date: "2026-12-08" }, list)).toBe("2026-12-08");
    expect(lastBackAt({ actual_return_date: "2026-12-25" }, list)).toBe(typed);
    expect(lastBackAt({ actual_return_date: null }, list)).toBe(typed);
    expect(lastBackAt({ actual_return_date: "2026-12-08" }, [])).toBe("2026-12-08");
  });
});
