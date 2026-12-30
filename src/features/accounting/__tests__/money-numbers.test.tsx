import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "@/app/theme";

const get = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({ api: { get } }));

import InvoicesTab from "../components/InvoicesTab";
import PaymentsTab from "../components/PaymentsTab";
import KpiCards from "../components/KpiCards";
import { useAccountingFilters } from "../hooks/useAccountingFilters";
import { useReportDates } from "@/stores/useReportStore";

const wrap = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider theme={createAppTheme()}>{ui}</ThemeProvider>
    </QueryClientProvider>,
  );

const summary = { total_amount: 90000, total_paid: 70000, outstanding: 20000, accrued_charges: 0, received: 60000 };
const reply = (extra: object) => get.mockResolvedValue({ rows: [], totalCount: 0, ...extra });
beforeEach(() => get.mockReset());
afterEach(() => vi.useRealTimers());

describe("accounting dates and pages", () => {
  it("starts on this month, and follows the day while nobody chose dates", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-30T06:00:00Z"));
    const { result, rerender } = renderHook(() => ({ list: useAccountingFilters(), overview: useReportDates() }));
    expect(result.current.list.filters).toMatchObject({ dateFrom: "2026-12-01", dateTo: "2026-12-30" });
    expect(result.current.overview).toEqual({ startDate: "2026-12-01", endDate: "2026-12-30" });
    vi.setSystemTime(new Date("2027-01-02T06:00:00Z"));
    rerender();
    expect(result.current.list.toQueryParams()).toMatchObject({ dateFrom: "2027-01-01", dateTo: "2027-01-02" });
    act(() => result.current.list.updateMultiple({ dateFrom: "", dateTo: "" })); // All time
    expect(result.current.list.toQueryParams().dateFrom).toBeUndefined();
  });

  it("goes to the next page, and back to page 1 when a filter changes", () => {
    const { result } = renderHook(() => useAccountingFilters());
    act(() => result.current.updateMultiple({ page: 2, pageSize: 50 }));
    expect(result.current.filters.page).toBe(2);
    act(() => result.current.updateMultiple({ dateFrom: "2026-10-01" }));
    expect(result.current.filters.page).toBe(1);
  });
});

describe("accounting numbers", () => {
  it("invoices: the shop's received money apart from what was paid on these bills", async () => {
    reply({ summary });
    wrap(<InvoicesTab />);
    expect((await screen.findAllByText(/60,000/)).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Received").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Paid on these bills").length).toBeGreaterThan(0);
  });

  it("invoices: no received tile while the list is narrowed, or from an older server", async () => {
    reply({ summary: { ...summary, received: null } });
    wrap(<InvoicesTab />);
    expect((await screen.findAllByText(/70,000/)).length).toBeGreaterThan(0);
    expect(screen.queryByText("Received")).toBeNull();
  });

  it("payments: in, given back and received for every page", async () => {
    reply({ summary: { in: 65000, given_back: 5000, received: 60000 } });
    wrap(<PaymentsTab />);
    expect((await screen.findAllByText(/60,000/)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/5,000/).length).toBeGreaterThan(0);
  });

  it("overview: no profit number without expenses, and what is owed in two parts", () => {
    wrap(<KpiCards isLoading={false} data={{ totalRevenue: 60000, totalExpenses: 0, netProfit: 59900, outstandingDebt: 40000, outstandingBilled: 15000, outstandingRunning: 25000, expensesEntered: false }} />);
    expect(screen.getByText("Rs. 60,000.00")).toBeTruthy();
    expect(screen.getByText("Not entered")).toBeTruthy();
    expect(screen.queryByText(/59,900/)).toBeNull();
    expect(screen.getByText(/Billed Rs\. 15,000\.00 · Still running Rs\. 25,000\.00/)).toBeTruthy();
  });
});
