import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "@/app/theme";

const mockNavigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }));
vi.mock("../api/dashboard.api", () => ({ fetchKPIs: vi.fn(), fetchUtilizationSparkline: vi.fn() }));

import * as api from "../api/dashboard.api";
import RevenueKPIWidget from "../widgets/RevenueKPIWidget";
import NetProfitWidget from "../widgets/NetProfitWidget";
import OutstandingDebtWidget from "../widgets/OutstandingDebtWidget";
import ActiveRentalsWidget from "../widgets/ActiveRentalsWidget";
import RevenueTrendChart from "../widgets/RevenueTrendChart";
import UtilizationSparkline from "../widgets/UtilizationSparkline";
import { byMonth, fillDays, filledOfTen, moneyParts, monthWeeks, niceCeil, trendChange } from "../lib/figures";
import { useAuthStore } from "@/stores/useAuthStore";
import { useDashboardStore } from "@/stores/useDashboardStore";

const wrap = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider theme={createAppTheme()}>{ui}</ThemeProvider>
    </QueryClientProvider>,
  );

const kpis = {
  totalRevenue: 98000,
  totalExpenses: 30000,
  depreciation: 8000,
  netProfit: 60000,
  outstandingDebt: 45710,
  activeRentalsCount: 12,
  revenueTrend: [
    { date: "2026-02-10", revenue: "1000.00" as unknown as number },
    { date: "2026-02-28", revenue: -500 },
    { date: "2026-03-01", revenue: 15000 },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  // 2 March, already the next day in Colombo while still 1 March in UTC.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-03-01T20:00:00Z"));
  vi.mocked(api.fetchKPIs).mockResolvedValue(kpis);
  useDashboardStore.getState().setPeriod(30);
});
afterEach(() => vi.useRealTimers());

describe("figures", () => {
  it("fills every day of the chosen dates across a month end", () => {
    const days = fillDays(kpis.revenueTrend, "2026-01-31", "2026-03-02");
    expect(days).toHaveLength(31);
    expect(days[0].date).toBe("2026-01-31");
    expect(days[days.length - 1].date).toBe("2026-03-02");
    expect(days.find((d) => d.date === "2026-02-28")!.value).toBe(-500);
    expect(days.find((d) => d.date === "2026-02-11")!.value).toBe(0);
    expect(fillDays([], "2026-03-01", "2026-03-01")).toEqual([{ date: "2026-03-01", value: 0 }]);
    expect(fillDays([], "", "")).toEqual([]);
  });

  it("adds long periods up by month, losing nothing", () => {
    const days = fillDays(kpis.revenueTrend, "2026-01-31", "2026-03-02");
    expect(byMonth(days)).toEqual([
      { date: "2026-01-01", value: 0 },
      { date: "2026-02-01", value: 500 },
      { date: "2026-03-01", value: 15000 },
    ]);
  });

  it("compares the latest day with money against the first, without a percent", () => {
    expect(trendChange(kpis.revenueTrend)).toEqual({ on: "2026-03-01", now: 15000, since: "2026-02-10", then: 1000 });
    expect(trendChange([])).toBeNull();
  });

  it("only draws parts that add up", () => {
    expect(moneyParts(kpis).map((p) => p.key)).toEqual(["in", "spent", "wear"]);
    expect(moneyParts({ ...kpis, netProfit: 68000 }).map((p) => p.key)).toEqual(["in", "spent"]);
    expect(moneyParts({ ...kpis, netProfit: 1 })).toEqual([]);
  });

  it("rounds the ten machines honestly", () => {
    expect(filledOfTen(0, 324)).toBe(0);
    expect(filledOfTen(1, 324)).toBe(1);
    expect(filledOfTen(124, 324)).toBe(4);
    expect(filledOfTen(323, 324)).toBe(9);
    expect(filledOfTen(324, 324)).toBe(10);
  });

  it("lays out a month Monday first and rounds the scale up", () => {
    expect(monthWeeks("2026-03")[0]).toEqual([null, null, null, null, null, null, "2026-03-01"]);
    expect(niceCeil(15000)).toBe(20000);
    expect(niceCeil(0)).toBe(0);
  });
});

describe("cards 1 to 6", () => {
  it("money in: the period once on the card, the two days compared only in the big view", async () => {
    wrap(<RevenueKPIWidget />);
    expect(await screen.findByText("Rs. 98,000")).toBeTruthy();
    expect(screen.queryByTestId("compare")).toBeNull();
    expect(screen.getByTestId("time-marker").textContent).toBe("30 days");
    fireEvent.click(screen.getByRole("button", { name: "Expand" }));
    expect(within(screen.getByRole("dialog")).getAllByRole("row")).toHaveLength(31);
    expect(within(screen.getByRole("dialog")).getByTestId("compare").textContent).toBe("1 Mar 15,000, 10 Feb 1,000");
  });

  it("left for us: the sum, and Lost when below zero", async () => {
    wrap(<NetProfitWidget />);
    expect((await screen.findByTestId("sum-left")).getAttribute("aria-label")).toBe("Left: Rs. 60,000");
    expect(screen.getByTestId("sum-wear")).toBeTruthy();

    vi.mocked(api.fetchKPIs).mockResolvedValue({ ...kpis, totalRevenue: 1000, netProfit: -37000 });
    wrap(<NetProfitWidget />);
    expect(await screen.findByLabelText("Lost: Rs. -37,000")).toBeTruthy();
  });

  it("left for us: no profit number while no spending is written down", async () => {
    useAuthStore.setState({ user: { user_id: 1, username: "u", permissions: ["accounting:view"] } as any });
    vi.mocked(api.fetchKPIs).mockResolvedValue({ ...kpis, totalExpenses: 0, depreciation: 31, netProfit: 97969, expensesEntered: false });
    wrap(<NetProfitWidget />);
    expect(await screen.findByText("Spending not entered")).toBeTruthy();
    expect(screen.queryByTestId("sum-left")).toBeNull();
    expect(screen.queryByText(/97,969/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/accounting", search: { tab: "expenses" } });
  });

  it("they owe us and bills open say what the number is made of", async () => {
    vi.mocked(api.fetchKPIs).mockResolvedValue({ ...kpis, outstandingBilled: 15710, outstandingRunning: 30000, openBillsCount: 20, waitingBillsCount: 8 });
    wrap(<><OutstandingDebtWidget /><ActiveRentalsWidget /></>);
    expect(await screen.findByRole("button", { name: /They owe us: Rs\. 45,710\. Billed 15,710\. Still running 30,000\./ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Bills open: 20\. Machines out 12\. To finish 8\./ })).toBeTruthy();
  });

  it("they owe us and bills open lead to their lists", async () => {
    wrap(<><OutstandingDebtWidget /><ActiveRentalsWidget /></>);
    fireEvent.click(await screen.findByRole("button", { name: /They owe us: Rs\. 45,710/ }));
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/reports/customers/collections", search: { owes_money: "1" } });
    fireEvent.click(screen.getByRole("button", { name: /Bills open: 12/ }));
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/invoices", search: { mode: "manage" } });
  });

  it("money each day: a column for empty and refund days, best day, and the calendar", async () => {
    useAuthStore.setState({ user: null });
    wrap(<RevenueTrendChart />);
    expect((await screen.findByTestId("day-2026-02-11")).getAttribute("data-value")).toBe("0");
    expect(screen.getByTestId("day-2026-02-28").getAttribute("data-value")).toBe("-500");
    expect(screen.getByTestId("day-2026-03-01").textContent).toBe("15K");
    expect(screen.getByText("Rs. 15,500")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Calendar" }));
    expect(screen.getByTestId("cal-2026-03-01").getAttribute("data-level")).toBe("4");
    fireEvent.click(screen.getByRole("button", { name: "Earlier month" }));
    expect(screen.getByTestId("cal-2026-02-28").getAttribute("data-level")).toBe("-1");
  });

  it("machines working: ten pictures and a column a day", async () => {
    vi.mocked(api.fetchUtilizationSparkline).mockResolvedValue({ sparklineData: [{ date: "2026-03-01", rented: 124, utilization: 38 }], currentRate: 38, totalOwned: 324 });
    const { container } = wrap(<UtilizationSparkline />);
    expect(await screen.findByText("124 of 324 working")).toBeTruthy();
    expect(screen.getAllByText("38%")).toHaveLength(2); // headline and today's column
    expect(screen.getByRole("img", { name: "4 in every 10" })).toBeTruthy();
    expect(container.querySelectorAll('[data-filled="true"]')).toHaveLength(4);
    expect(screen.getByTestId("use-2026-03-01").getAttribute("data-value")).toBe("38");
  });

  it("says so and offers retry when loading fails", async () => {
    vi.mocked(api.fetchKPIs).mockRejectedValue(new Error("no"));
    wrap(<RevenueKPIWidget />);
    expect(await screen.findByText("Could not load")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(api.fetchKPIs).toHaveBeenCalledTimes(2);
  });
});
