import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "@/app/theme";

const mockNavigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }));
vi.mock("../api/dashboard.api", () => ({ fetchReturnsDueToday: vi.fn(), fetchMaintenanceQueue: vi.fn(), fetchOpenInvoices: vi.fn() }));
vi.mock("@/lib/api", () => ({ api: { get: vi.fn(async () => ({ data: {} })) } }));
const controls = vi.fn();
vi.mock("@/features/collections/components/RowCallControls", () => ({
  RowCallControls: (props: any) => {
    controls(props);
    return <button type="button">call {props.customerName}</button>;
  },
}));
vi.mock("@/features/whatsapp/components/WhatsAppButton", () => ({ WhatsAppButton: () => null }));

import * as api from "../api/dashboard.api";
import ActionableReturnsTable from "../widgets/ActionableReturnsTable";
import MaintenanceQueueWidget from "../widgets/MaintenanceQueueWidget";
import OpenMoneyWidget from "../widgets/OpenMoneyWidget";
import { bucketInFilter } from "../lib/figures";
import OpenReturnsWidget from "../widgets/OpenReturnsWidget";
import i18n from "@/i18n";
import { useDates } from "../components/useDates";

const wrap = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider theme={createAppTheme()}>{ui}</ThemeProvider>
    </QueryClientProvider>,
  );

const item = (line_id: number, name: string, days_overdue: number) => ({
  line_id, invoice_id: 200 + line_id, customer_id: line_id, first_name: name, last_name: "", company_name: null,
  customer_type: "Individual" as const, phone_number: "0771112222", equipment_name: "Mixer",
  expected_return_date: "2026-11-24", borrow_quantity: 2, days_overdue,
});

const log = (log_id: number, repair_status: any, tech: string | null) => ({
  log_id, repair_status, defective_quantity: 1, pending_quantity: 1, repaired_quantity: 0, reported_date: "2026-11-01",
  defect_description: "Cable cut", equipment_name: `Drill ${log_id}`, serial_number: `S-${log_id}`, category_name: "Drills",
  tech_first_name: tech, tech_last_name: tech ? "P" : null,
});

beforeEach(() => vi.clearAllMocks());

describe("coming back", () => {
  beforeEach(() => {
    vi.mocked(api.fetchReturnsDueToday).mockResolvedValue({ items: [item(1, "Ann", 9), item(2, "Ben", 0)], total: 2, overdueCount: 1 });
  });

  it("filters by the tiles and keeps every row action", async () => {
    wrap(<ActionableReturnsTable />);
    expect(await screen.findByText("Ann")).toBeTruthy();
    expect(screen.getByText("9 days late")).toBeTruthy();
    expect(screen.getByTestId("late-dots").querySelectorAll("[data-dot]")).toHaveLength(7);

    fireEvent.click(screen.getByRole("button", { name: /Late$/ }));
    expect(screen.queryByText("Ben")).toBeNull();
    expect(screen.getByText("Ann")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "See bill" }));
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/invoices", search: { mode: "manage", invoiceId: 201 } });
    expect(controls).toHaveBeenCalledWith(expect.objectContaining({ customerId: 1, customerName: "Ann ", phone: "0771112222", invoiceIds: [201] }));
  });

  it("says nothing is due when the list is empty", async () => {
    vi.mocked(api.fetchReturnsDueToday).mockResolvedValue({ items: [], total: 0, overdueCount: 0 });
    wrap(<ActionableReturnsTable />);
    expect(await screen.findByText("Nothing due back")).toBeTruthy();
  });
});

describe("broken", () => {
  it("shows the three steps, filters by one, and lists all in the big table", async () => {
    vi.mocked(api.fetchMaintenanceQueue).mockResolvedValue({ items: [log(1, "Pending Assignment", null), log(2, "In Repair", "Sam")], total: 2, pendingCount: 1 });
    wrap(<MaintenanceQueueWidget />);
    expect(await screen.findAllByTestId("broken-row")).toHaveLength(2);
    expect(screen.getByText("Nobody yet")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /1\s*Being fixed/ }));
    expect(screen.getAllByTestId("broken-row")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Expand" }));
    expect(within(screen.getByRole("dialog")).getAllByRole("row")).toHaveLength(2);
  });

  it("is happy when nothing is broken, and retries on error", async () => {
    vi.mocked(api.fetchMaintenanceQueue).mockRejectedValueOnce(new Error("x")).mockResolvedValue({ items: [], total: 0, pendingCount: 0 });
    wrap(<MaintenanceQueueWidget />);
    fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Nothing broken")).toBeTruthy();
  });
});

describe("money owed columns", () => {
  it("is solid from the age filter up", () => {
    expect([bucketInFilter("0_7", 0), bucketInFilter("0_7", 7), bucketInFilter("8_14", 7), bucketInFilter("15_30", 30), bucketInFilter("31_90", 30)]).toEqual([true, false, true, false, true]);
  });

  it("follows the column and the button, and shows the server's call counts", async () => {
    vi.mocked(api.fetchOpenInvoices).mockResolvedValue({
      summary: { money: { count: 1, owed: 500, owedWithItemsOut: 0, accruedCharges: 0 }, returns: { count: 0, unitsOut: 0, overdueCount: 0 }, both: { count: 0, owed: 0 } },
      buckets: [{ key: "0_7", count: 0, owed: 0 }, { key: "8_14", count: 1, owed: 500 }, { key: "15_30", count: 0, owed: 0 }, { key: "31_90", count: 0, owed: 0 }, { key: "90_plus", count: 0, owed: 0 }],
      rows: [],
      totalCount: 0,
      callFilterCounts: { promised: 3 },
    });
    wrap(<OpenMoneyWidget />);
    const column = await screen.findByTestId("aging-segment-15_30");
    fireEvent.click(column);
    await waitFor(() => expect(api.fetchOpenInvoices).toHaveBeenLastCalledWith(expect.objectContaining({ olderThanDays: 14 })));
    fireEvent.click(screen.getByRole("button", { name: "> 3 months" }));
    await waitFor(() => expect(api.fetchOpenInvoices).toHaveBeenLastCalledWith(expect.objectContaining({ olderThanDays: 90 })));
    fireEvent.click(screen.getByTestId("call-filter"));
    expect(screen.getByRole("menuitemradio", { name: "Promised (3)" })).toBeTruthy();
  });
});

describe("empty lists name their filter", () => {
  const nothing = {
    summary: { money: { count: 0, owed: 0, owedWithItemsOut: 0, accruedCharges: 0 }, returns: { count: 0, unitsOut: 0, overdueCount: 0 }, both: { count: 0, owed: 0 } },
    buckets: [],
    rows: [],
    totalCount: 0,
  };

  it("says all back only when nothing at all is filtered", async () => {
    vi.mocked(api.fetchOpenInvoices).mockResolvedValue(nothing);
    wrap(<OpenReturnsWidget />);
    expect(await screen.findByText("None over 1 week")).toBeTruthy();
    expect(screen.queryByText("All back")).toBeNull();
    expect(screen.getByText("over 1 week")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "All time" }));
    expect(await screen.findByText("All back")).toBeTruthy();

    fireEvent.click(screen.getByLabelText("Only overdue"));
    expect(await screen.findByText("Nothing late")).toBeTruthy();

    fireEvent.click(screen.getByTestId("call-filter"));
    fireEvent.click(screen.getByRole("menuitemradio", { name: /Promised/ }));
    expect(await screen.findByText("None in this call group")).toBeTruthy();
  });
});

it("shows only the bill for the automatic return note, and staff's words as written", async () => {
  const note = "Automatically logged during return for Invoice INV-9. Needs inspection.";
  vi.mocked(api.fetchMaintenanceQueue).mockResolvedValue({
    items: [{ ...log(1, "In Repair", null), defect_description: note }, { ...log(2, "In Repair", null), defect_description: "See INV-9 hose" }],
    total: 2,
    pendingCount: 0,
  });
  wrap(<MaintenanceQueueWidget />);
  expect(await screen.findByText("INV-9")).toBeTruthy();
  expect(screen.queryByText(note)).toBeNull();
  expect(screen.getByText("See INV-9 hose")).toBeTruthy();
});

it("names days and months from the locale files in Sinhala", async () => {
  await i18n.changeLanguage("si");
  const Probe = () => <p>{useDates().format("2026-12-25", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>;
  wrap(<Probe />);
  expect(screen.getByText("2026 දෙසැම්බර් 25, සිකුරාදා")).toBeTruthy();
  await i18n.changeLanguage("en");
});
