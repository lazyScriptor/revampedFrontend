import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({ api: { patch: vi.fn(async () => ({})), put: vi.fn(async () => ({})), post: vi.fn(async () => ({})), get: vi.fn() } }));

import { api } from "@/lib/api";
import { compactAndPackLayout, useDashboardStore } from "@/stores/useDashboardStore";

// The server's catalog still uses 12-column sizes: a KPI is 3 wide × 2 tall.
const serverKpiDef = {
  widget_key: "revenue_kpi", display_name: "Revenue", description: "", required_permission: null,
  default_w: 3, default_h: 2, min_w: 2, min_h: 2,
};

const kpi = () => useDashboardStore.getState().layout.find((i) => i.i === "revenue_kpi")!;

describe("dashboard card sizes", () => {
  beforeEach(() => {
    useDashboardStore.getState().loadConfig({ layout: [], savedFilters: null, widgetCatalog: [serverKpiDef as any] });
  });

  it("starts KPI cards at one column by one row", () => {
    expect(kpi()).toMatchObject({ w: 1, h: 1 });
  });

  it("a KPI removed and added again comes back small, not 12-column sized", () => {
    const { toggleWidget } = useDashboardStore.getState();
    toggleWidget(serverKpiDef as any);
    toggleWidget(serverKpiDef as any);
    expect(kpi()).toMatchObject({ w: 1, h: 1 });
  });

  it("width 1 after a wider size goes back to the smallest card", () => {
    const { setWidgetWidth } = useDashboardStore.getState();
    setWidgetWidth("revenue_kpi", 3);
    setWidgetWidth("revenue_kpi", 1);
    expect(kpi()).toMatchObject({ w: 1, h: 1 });
  });

  it("clamps width to 4 while preserving user-resized height above minH", () => {
    const fixed = compactAndPackLayout([
      { i: "revenue_kpi", x: 0, y: 0, w: 1, h: 2 },
      { i: "revenue_trend_chart", x: 0, y: 2, w: 6, h: 3 },
    ]);
    expect(fixed.find((i) => i.i === "revenue_kpi")).toMatchObject({ w: 1, h: 2 });
    expect(fixed.find((i) => i.i === "revenue_trend_chart")).toMatchObject({ w: 4, h: 3 });
  });
});

describe("adding a card", () => {
  const list = (widget_key: string) => ({ ...serverKpiDef, widget_key, default_w: 6, default_h: 6 });

  it("adds it two wide at the end, moving nothing, and it stays there on the next load", () => {
    useDashboardStore.getState().loadConfig({ layout: [], savedFilters: null, widgetCatalog: [serverKpiDef as any] });
    const before = useDashboardStore.getState().layout;
    useDashboardStore.getState().toggleWidget(list("idle_machines") as any);
    const after = useDashboardStore.getState().layout;
    expect(after.slice(0, before.length)).toEqual(before);
    const added = after[after.length - 1];
    expect(added).toMatchObject({ i: "idle_machines", w: 2, h: 3 });
    expect(added.y).toBeGreaterThanOrEqual(Math.max(...before.map((i) => i.y)));
    expect(compactAndPackLayout(after).slice(-1)[0].i).toBe("idle_machines");
  });
});

describe("dates", () => {
  const store = () => useDashboardStore.getState();
  const load = (savedFilters: any) => store().loadConfig({ layout: [], savedFilters, widgetCatalog: [serverKpiDef as any] });
  const dates = () => [store().globalFilters.startDate, store().globalFilters.endDate];
  const day = (ymd: string) => vi.setSystemTime(new Date(`${ymd}T06:00:00Z`));

  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(api.patch).mockClear();
    day("2026-12-30");
    useDashboardStore.setState({ isConfigLoaded: false });
  });
  afterEach(() => vi.useRealTimers());

  // Seen on a live shop: "30 days" was saved as 20 Nov – 20 Dec and still showed those days on 30 Dec.
  it("never opens on old saved dates: this month instead", () => {
    load({ startDate: "2026-11-20", endDate: "2026-12-20", warehouseId: 4 });
    expect(dates()).toEqual(["2026-12-01", "2026-12-30"]);
    expect(store().globalFilters.warehouseId).toBe(4);
  });

  it("opens on the last button pressed, with today's dates, counting today as one of the days", () => {
    load({ period: 30, startDate: "2026-11-20", endDate: "2026-12-20" });
    expect(dates()).toEqual(["2026-12-01", "2026-12-30"]);
    store().setPeriod(7);
    expect(dates()).toEqual(["2026-12-24", "2026-12-30"]);
    vi.runAllTimers();
    expect(vi.mocked(api.patch).mock.calls[0][1]).toMatchObject({ filters: { period: 7, warehouseId: null } });
  });

  it("moves along when the day or the month changes while the page stays open", () => {
    load(null);
    day("2026-12-31");
    store().keepDatesCurrent();
    expect(dates()).toEqual(["2026-12-01", "2026-12-31"]);
    day("2027-01-01");
    store().keepDatesCurrent();
    expect(dates()).toEqual(["2027-01-01", "2027-01-01"]);
  });

  it("leaves typed dates alone while the page is open, and does not save them", () => {
    load({ period: "month" });
    store().setOwnDates("2026-10-01", "2026-10-31");
    day("2027-01-05");
    store().keepDatesCurrent();
    load({ period: "month" }); // the settings are read again in the background
    expect(dates()).toEqual(["2026-10-01", "2026-10-31"]);
    store().setWarehouse(2);
    vi.runAllTimers();
    expect(vi.mocked(api.patch).mock.calls[0][1]).toMatchObject({ filters: { period: "month", startDate: "2027-01-01", warehouseId: 2 } });
  });
});
