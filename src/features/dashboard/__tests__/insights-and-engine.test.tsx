import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "@/app/theme";

vi.mock("../api/dashboard.api", () => ({ fetchEquipmentInsights: vi.fn(), fetchDashboardConfig: vi.fn() }));
vi.mock("@/lib/api", () => ({ api: { get: vi.fn(async () => ({ data: [] })), patch: vi.fn(async () => ({})) } }));
vi.mock("../widgets/WidgetRegistry", () => ({
  WIDGET_COMPONENTS: Object.fromEntries(["revenue_kpi", "idle_machines", "open_money"].map((key) => [key, () => <div>widget {key}</div>])),
}));

import * as api from "../api/dashboard.api";
import CategoryRevenueWidget from "../widgets/CategoryRevenueWidget";
import TopEarningMachinesWidget from "../widgets/TopEarningMachinesWidget";
import IdleMachinesWidget from "../widgets/IdleMachinesWidget";
import DashboardEngine from "../DashboardEngine";
import { useAuthStore } from "@/stores/useAuthStore";

const wrap = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider theme={createAppTheme()}>{ui}</ThemeProvider>
    </QueryClientProvider>,
  );

const machine = (id: number, over: object = {}) => ({
  equipment_id: id, name: `Mixer ${id}`, serial: `S${id}`, category_id: 1, warehouse: "Main", owned: 1,
  revenue: 1000 * id, rentals: id, daysRented: 3, utilizationPct: 10, unitsOut: 0, defects: 0,
  purchaseCost: 50000, lifetimeRevenue: 60000, paybackPct: 120, idle: false, ...over,
});
const family = (name: string, revenue: number) => ({
  name, revenue, category_id: 1, machines: 2, units: 3, rentals: 4, utilizationPct: 25, types: [],
  idleMachines: 0, unitsOut: 0, defects: 0, purchaseCost: 0, lifetimeRevenue: 0, paybackPct: null,
});
const insights = (over: object = {}) => ({
  dateRange: { startDate: "2026-02-01", endDate: "2026-03-01", days: 28 },
  totals: { idleMachines: 12 },
  families: ["A", "B", "C", "D", "E", "F", "G"].map((n, i) => family(n, 700 - i * 100)),
  topEarners: [4, 3, 2, 1].map((i) => machine(i)),
  idleMachines: [machine(8, { purchaseCost: 90000, unitsOut: 1 }), machine(9, { purchaseCost: 10000 })],
  ...over,
}) as any;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.fetchEquipmentInsights).mockResolvedValue(insights());
});

describe("cards 9 to 11", () => {
  it("folds the small kinds into Others, and lists all in the big view", async () => {
    wrap(<CategoryRevenueWidget />);
    expect(await screen.findByText("Others")).toBeTruthy();
    expect(screen.getByText("Others").closest("li")!.textContent).toContain("300"); // F 200 + G 100
    expect(screen.queryByText("F")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Expand" }));
    expect(within(screen.getByRole("dialog")).getAllByRole("row")).toHaveLength(8);
  });

  it("gives the first three medals, and shows price earned back in the big view", async () => {
    wrap(<TopEarningMachinesWidget />);
    expect(await screen.findAllByTestId("medal")).toHaveLength(3);
    expect(screen.getByText("4 times")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Expand" }));
    expect(within(screen.getByRole("dialog")).getAllByTestId("payback-bar")).toHaveLength(4);
  });

  it("shows sleeping machines, saying the sum is only of those listed", async () => {
    wrap(<IdleMachinesWidget />);
    expect(await screen.findAllByTestId("idle-tile")).toHaveLength(2);
    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.getByText("Dearest 2: Rs. 100,000")).toBeTruthy();
    expect(screen.getByText("Out now")).toBeTruthy();
  });

  it("says all working when none sleep", async () => {
    vi.mocked(api.fetchEquipmentInsights).mockResolvedValue(insights({ totals: { idleMachines: 0 }, idleMachines: [] }));
    wrap(<IdleMachinesWidget />);
    expect(await screen.findByText("All working")).toBeTruthy();
  });
});

describe("cards and permission", () => {
  const def = (widget_key: string, required_permission: string | string[] | null) => ({
    widget_key, display_name: widget_key, description: "", required_permission, default_w: 2, default_h: 2, min_w: 1, min_h: 1,
  });
  const config = {
    layout: [{ i: "revenue_kpi", x: 0, y: 0, w: 1, h: 1 }, { i: "idle_machines", x: 2, y: 0, w: 2, h: 3 }],
    savedFilters: null,
    widgetCatalog: [def("revenue_kpi", null), def("idle_machines", "inventory_permission")],
  };

  it("leaves out a card the person may not see", async () => {
    useAuthStore.setState({ user: { user_id: 1, username: "u", permissions: [] } as any });
    vi.mocked(api.fetchDashboardConfig).mockResolvedValue(config);
    wrap(<DashboardEngine />);
    expect(await screen.findByText("widget revenue_kpi")).toBeTruthy();
    expect(screen.queryByText("widget idle_machines")).toBeNull();
  });

  it("shows the money owed list to a cashier, who may open bills but not reports", async () => {
    useAuthStore.setState({ user: { user_id: 1, username: "u", permissions: ["invoice:view"] } as any });
    vi.mocked(api.fetchDashboardConfig).mockResolvedValue({
      ...config,
      layout: [{ i: "open_money", x: 0, y: 0, w: 2, h: 3 }, { i: "idle_machines", x: 2, y: 0, w: 2, h: 3 }],
      widgetCatalog: [def("open_money", ["invoice:view", "inventory_permission"]), def("idle_machines", "inventory_permission")],
    });
    wrap(<DashboardEngine />);
    expect(await screen.findByText("widget open_money")).toBeTruthy();
    expect(screen.queryByText("widget idle_machines")).toBeNull();
  });
});
