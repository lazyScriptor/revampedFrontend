import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "@/app/theme";
import en from "@/i18n/locales/en.json";
import si from "@/i18n/locales/si.json";

vi.mock("@/lib/api", () => ({ api: { get: vi.fn(async () => ({ data: [] })), patch: vi.fn(async () => ({})) } }));

import EditModePanel from "../EditModePanel";
import { DashCard } from "../components/DashCard";
import { WIDGET_META } from "../components/widgetMeta";
import { useDashboardStore } from "@/stores/useDashboardStore";
import { useAuthStore } from "@/stores/useAuthStore";

const wrap = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider theme={createAppTheme()}>{ui}</ThemeProvider>
    </QueryClientProvider>,
  );

const catalog = (key: string, permission: string | null = null) => ({
  widget_key: key, display_name: "Server name", description: "", required_permission: permission,
  default_w: 6, default_h: 4, min_w: 1, min_h: 1,
});

describe("card shell", () => {
  const base = { icon: <span />, title: "Card", covers: "now" as const };

  it("shows grey shapes while loading", () => {
    wrap(<DashCard {...base} loading>body</DashCard>);
    expect(screen.getByRole("status").getAttribute("aria-busy")).toBe("true");
    expect(screen.queryByText("body")).toBeNull();
  });

  it("shows one sentence and a retry button on error", () => {
    const retry = vi.fn();
    wrap(<DashCard {...base} error onRetry={retry}>body</DashCard>);
    expect(screen.getByText("Could not load")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(retry).toHaveBeenCalled();
  });

  it("shows the empty words", () => {
    wrap(<DashCard {...base} empty={{ icon: <span />, words: "All back" }}>body</DashCard>);
    expect(screen.getByText("All back")).toBeTruthy();
  });

  it("opens big with its own content and closes again", async () => {
    wrap(<DashCard {...base} big={<span>the table</span>}>small</DashCard>);
    fireEvent.click(screen.getByRole("button", { name: "Expand" }));
    const dialog = screen.getByRole("dialog", { name: "Card" });
    expect(within(dialog).getByText("the table")).toBeTruthy();
    expect(within(dialog).getByTestId("time-marker").textContent).toBe("Now");
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
  });

  it("says which days it covers", () => {
    useDashboardStore.setState({ globalFilters: { startDate: "2020-01-01", endDate: "2020-01-09", warehouseId: 3 } });
    wrap(<DashCard {...base} covers="filter" wholeShop>body</DashCard>);
    expect(screen.getByTestId("time-marker").textContent).toBe("1 Jan – 9 Jan · All depots");
  });
});

describe("customise panel", () => {
  beforeEach(() => {
    useAuthStore.setState({ user: { user_id: 1, username: "u", permissions: [] } as any });
    useDashboardStore.setState({
      isPanelOpen: true,
      isEditMode: true,
      isConfigLoaded: false, // nothing is saved from a test
      layout: [{ i: "revenue_kpi", x: 0, y: 0, w: 1, h: 1 }],
      widgetCatalog: [catalog("revenue_kpi"), catalog("idle_machines"), catalog("new_thing")],
    });
  });

  it("uses our names, the server's for a card it does not know, and adds and removes", () => {
    wrap(<EditModePanel />);
    expect(screen.getByText("Money in")).toBeTruthy();
    expect(screen.getByText("Server name")).toBeTruthy();

    act(() => void fireEvent.click(screen.getByTestId("panel-idle_machines")));
    expect(useDashboardStore.getState().layout.map((l) => l.i)).toContain("idle_machines");
    act(() => void fireEvent.click(screen.getByTestId("panel-revenue_kpi")));
    expect(useDashboardStore.getState().layout.map((l) => l.i)).not.toContain("revenue_kpi");
  });

  it("changes a card's width in columns", () => {
    useDashboardStore.getState().setWidgetWidth("revenue_kpi", 3);
    expect(useDashboardStore.getState().layout[0].w).toBe(3);
  });
});

describe("words", () => {
  it("has every new key in both languages", () => {
    const enKeys = Object.keys((en as any).dashboard.simple).sort();
    expect(Object.keys((si as any).dashboard.simple).sort()).toEqual(enKeys);
    for (const { title } of Object.values(WIDGET_META)) expect(enKeys).toContain(title.split(".").pop());
  });
});
