import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@mui/material";
import { createAppTheme } from "@/app/theme";

const h = vi.hoisted(() => ({
  settings: null as any,
  previewMutate: vi.fn(),
  saveAsync: vi.fn(),
  applyAsync: vi.fn(),
  revertAsync: vi.fn(),
}));

vi.mock("@/features/data-arena/api/bulkJobs.api", () => ({
  getBulkJob: vi.fn().mockResolvedValue({ job_id: 9, status: "processing", progress: 40, processed_count: 4, total_count: 10 }),
}));

vi.mock("../../hooks/useCustomerTiers", () => ({
  useTierSettings: () => ({ data: h.settings, isLoading: false, isError: false }),
  usePreviewTierSettings: () => ({ mutate: h.previewMutate }),
  useUpdateTierSettings: () => ({ mutateAsync: h.saveAsync, isPending: false }),
  useApplyTierSuggestion: () => ({ mutateAsync: h.applyAsync, isPending: false }),
  useDismissTierSuggestion: () => ({ mutate: vi.fn(), isPending: false }),
  useRevertTierSettings: () => ({ mutateAsync: h.revertAsync, isPending: false }),
}));

import CustomerTiersSettingsPage from "../CustomerTiersSettingsPage";

const tier = (level: number, en: string, min: number, bills: number | null = null, color = "neutral") => ({
  level, key: en.toLowerCase(), name: { en, si: "" }, color, icon: "dot", min_amount: min, min_bills: bills, combine: "either",
});
const baseSettings = () => ({
  enabled: true, line_mode: "fixed", rank_shares: [5, 15, 30, 50], monthly_check: true, metric: "paid", window_days: 180,
  tiers: [tier(1, "Key", 25000, null, "amber"), tier(2, "Regular", 10000, 5, "success"), tier(3, "Occasional", 2000, null, "info"), tier(4, "New", 0)],
  downgrade_grace_days: 30,
  unpaid_cap: { enabled: true, max_owed: 50000, max_days_since_payment: 30, cap_at_level: 3 },
  blacklisted_level: 4,
  show_on: { pos: true, customer_list: true, invoices: true, call_popup: true, reports: true },
});
const previewResult = {
  tiers: [
    { level: 1, name: "Key", color: "amber", icon: "star", customer_count: 3, customer_share_pct: 2, metric_total: 117000, revenue_share_pct: 19, owed_total: 0 },
    { level: 2, name: "Regular", color: "success", icon: "check", customer_count: 13, customer_share_pct: 7, metric_total: 194000, revenue_share_pct: 32, owed_total: 0 },
    { level: 3, name: "Occasional", color: "info", icon: "dot", customer_count: 47, customer_share_pct: 25, metric_total: 216000, revenue_share_pct: 35, owed_total: 0 },
    { level: 4, name: "New", color: "neutral", icon: "dot", customer_count: 122, customer_share_pct: 66, metric_total: 88000, revenue_share_pct: 14, owed_total: 0 },
  ],
  total_customers: 185, total_metric: 615000, total_owed: 0, moved_count: 2,
  changes: [
    { customer_id: 1, display_name: "Sample Customer One", from_level: 3, from_name: "Occasional", to_level: 2, to_name: "Regular", reason: "settings_changed", metric_value: 12000, bill_count: 2 },
    { customer_id: 2, display_name: "Sample Customer Two", from_level: 2, from_name: "Regular", to_level: 3, to_name: "Occasional", reason: "settings_changed", metric_value: 3000, bill_count: 1 },
  ],
};

const renderPage = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider theme={createAppTheme()}>
        <CustomerTiersSettingsPage />
      </ThemeProvider>
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  h.settings = { settings: baseSettings(), suggestion: null, history: [] };
  h.previewMutate.mockImplementation((_draft: any, opts: any) => opts?.onSuccess?.(previewResult));
});

describe("CustomerTiersSettingsPage", () => {
  it("shows the validation message when thresholds increase down the list and blocks saving", async () => {
    renderPage();
    const amount = screen.getByLabelText("From amount (LKR) 3");
    fireEvent.change(amount, { target: { value: "15000" } });
    const issues = await screen.findByTestId("tier-issues");
    expect(issues).toHaveTextContent("Tier 3 cannot ask for more than tier 2.");
    expect(screen.getByRole("button", { name: "Save and recalculate" })).toBeDisabled();
  });

  it("requires the last tier to be a catch-all and rank shares to add to 100", async () => {
    renderPage();
    fireEvent.change(screen.getByLabelText("From amount (LKR) 4"), { target: { value: "0" } });
    expect(screen.queryByTestId("tier-issues")).toBeNull();
    // Rank mode with shares that do not total 100
    fireEvent.mouseDown(screen.getByLabelText("Lines"));
    fireEvent.click(await screen.findByRole("option", { name: "By rank (top share)" }));
    const shares = within(await screen.findByTestId("rank-shares")).getAllByRole("spinbutton");
    fireEvent.change(shares[0], { target: { value: "10" } });
    expect(await screen.findByTestId("tier-issues")).toHaveTextContent("Rank shares must add up to 100");
  });

  it("debounces the preview call and lists who would change tier", async () => {
    vi.useFakeTimers();
    renderPage();
    expect(h.previewMutate).not.toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(700); });
    expect(h.previewMutate).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
    const toggle = screen.getByTestId("tier-changes-toggle");
    expect(toggle).toHaveTextContent("2 customers would change tier");
    fireEvent.click(toggle);
    const list = await screen.findByTestId("tier-changes-list");
    expect(list).toHaveTextContent("Sample Customer One");
    expect(list).toHaveTextContent("Occasional → Regular");
  });

  it("saves the draft and shows recalculation progress", async () => {
    h.saveAsync.mockResolvedValue({ settings: { ...baseSettings(), window_days: 90 }, job: { job_id: 9 } });
    renderPage();
    fireEvent.mouseDown(screen.getByLabelText("Period"));
    fireEvent.click(await screen.findByRole("option", { name: "Last 90 days" }));
    fireEvent.click(screen.getByRole("button", { name: "Save and recalculate" }));
    await waitFor(() => expect(h.saveAsync).toHaveBeenCalledTimes(1));
    expect(h.saveAsync.mock.calls[0][0].window_days).toBe(90);
    expect(await screen.findByTestId("tier-recalc-progress")).toHaveTextContent("Recalculating tiers: 4 of 10");
  });

  it("applies the monthly suggestion with one click", async () => {
    h.settings = {
      settings: baseSettings(),
      suggestion: { created_at: "2026-12-01", reason_code: "top_tier_too_small", reason_message: "Key has only 1 customer. Suggested: Key from 25,000 to 40,000.", total_customers: 185, proposed_tiers: baseSettings().tiers, before_counts: {}, after_counts: {}, moved_count: 4 },
      history: [],
    };
    h.applyAsync.mockResolvedValue({ settings: baseSettings(), job: { job_id: 9 } });
    renderPage();
    const card = screen.getByTestId("tier-suggestion-card");
    expect(card).toHaveTextContent("Suggested: Key from 25,000 to 40,000.");
    fireEvent.click(within(card).getByRole("button", { name: "Apply suggestion" }));
    await waitFor(() => expect(h.applyAsync).toHaveBeenCalledTimes(1));
  });

  it("reverts to an earlier setting after confirming", async () => {
    h.settings = {
      settings: baseSettings(),
      suggestion: null,
      history: [{ history_id: 5, previous_settings: baseSettings(), new_settings: baseSettings(), source: "manual", customers_moved: 3, changed_by: 1, createdAt: "2026-12-10T10:00:00Z", ChangedByUser: { user_id: 1, username: "owner" } }],
    };
    h.revertAsync.mockResolvedValue({ settings: baseSettings(), job: { job_id: 9 } });
    renderPage();
    const row = screen.getByTestId("tier-settings-history");
    fireEvent.click(within(row).getByRole("button", { name: "Revert" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Revert" }));
    await waitFor(() => expect(h.revertAsync).toHaveBeenCalledWith(5));
  });
});
