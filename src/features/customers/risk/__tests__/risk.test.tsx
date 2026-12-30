import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import InvoicesRoute from "@/routes/Invoices";
import { usePosCartStore } from "@/features/invoices/store/posCartStore";
import { useAuthStore } from "@/stores/useAuthStore";
import CallTodayPage from "../CallTodayPage";
import RiskSettingsPage from "../RiskSettingsPage";

const { post, get, put } = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn(), put: vi.fn() }));
vi.mock("@/lib/api", () => ({ api: { post, get, put, patch: vi.fn(), delete: vi.fn() } }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn(), useSearch: () => ({ mode: "dispatch" }) }));
vi.mock("@/features/invoices/components/InvoiceReceipt", () => ({ InvoiceReceipt: () => null }));
vi.mock("@/features/invoices/components/PosLedgerPanel", async (o) => ({ ...(await o<any>()), PosLedgerPanel: () => null }));

const settings = { mode: "block", askReturnDay: true, warnDays: 14, stopDays: 30, limitMin: 2500, limitMax: 15000 };
const red = { customer_id: 44, name: "Nimal Perera", level: "red", reason: "days", days: 40, owes: 21000, due: 21000, limit: 2500, is_new: false, bills: [] };
let risk: any;
let calls: any;

const line = (over = {}) => ({ kind: "rental", cart_id: "r1", equipment_id: 3, equipment_name: "Drill", available_qty: 4, is_bulk_item: true, borrow_quantity: 1, borrow_date: "2026-12-31", expected_return_date: "2027-01-02", locked_base_price: 100, locked_minimum_days: 1, locked_extra_daily_rate: 100, pricing_mode: "daily", track_overdue: true, ...over }) as any;
const show = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const newBill = (over = {}) => {
  show(<InvoicesRoute />);
  act(() => {
    usePosCartStore.getState().setSelectedCustomer({ customer_id: 44, first_name: "Nimal", last_name: "Perera" });
    usePosCartStore.getState().setRentalLines(() => [line(over)]);
  });
};
const refuse = (status: number, code: string | null) => Object.assign(new Error("no"), { status, data: { code }, response: { status, data: { code, message: "no" } } });

beforeEach(() => {
  vi.clearAllMocks();
  act(() => usePosCartStore.getState().resetAll());
  useAuthStore.setState({ user: { roles: ["admin"], plan: { features: { retail: false } } } } as any);
  risk = { mode: "block", risk: red, needs_code: true, approvers: [{ user_id: 7, display_name: "The Owner" }] };
  calls = { steps: [7, 14, 21, 30], customers: [] };
  get.mockImplementation(async (url: string) =>
    url === "/config/customer-risk" ? { data: settings } : url.endsWith("/risk") ? { data: risk } : url === "/customers/call-today" ? { data: calls } : {});
  post.mockResolvedValue({ data: { invoice: { invoice_id: 9 } } });
});

describe("a late customer at the new bill", () => {
  const typeCode = async (code: string) => {
    fireEvent.change(await screen.findByTestId("owner-code"), { target: { value: code } });
    fireEvent.click(screen.getByRole("button", { name: "Allow" }));
    fireEvent.click(await screen.findByRole("button", { name: "Give" }));
  };
  const pressGive = async () => {
    await waitFor(() => expect(screen.getByTestId("give-button")).not.toHaveAttribute("aria-disabled"));
    fireEvent.click(screen.getByTestId("give-button"));
  };

  it("shows the colour, how long and how much", async () => {
    newBill();
    const card = await screen.findByTestId("risk-card");
    expect(card).toHaveAttribute("data-level", "red");
    expect(card).toHaveTextContent("Do not give");
    expect(card).toHaveTextContent("Rs. 21,000");
    expect(card).toHaveTextContent("40 days not paid");
  });

  it("asks for the owner's code and sends it with the bill", async () => {
    newBill();
    await pressGive();
    await typeCode("4321");
    await waitFor(() => expect(post).toHaveBeenCalledWith("/invoices", expect.objectContaining({ risk_approval: { approver_user_id: 7, code: "4321" } })));
  });

  it("asks again after a wrong code", async () => {
    post.mockRejectedValueOnce(refuse(403, "wrong_code"));
    newBill();
    await pressGive();
    await typeCode("1111");
    expect(await screen.findByText("Wrong code")).toBeInTheDocument();
    expect(screen.getByTestId("owner-code")).toHaveValue("");
    await typeCode("4321");
    await waitFor(() => expect(post).toHaveBeenCalledTimes(2));
    expect(post.mock.calls[1][1].risk_approval.code).toBe("4321");
  });

  it("only warns while the shop has not turned blocking on", async () => {
    risk = { ...risk, mode: "warn", needs_code: false, approvers: [] };
    newBill();
    expect(await screen.findByTestId("risk-card")).toHaveAttribute("data-level", "red");
    await pressGive();
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Give" }));
    await waitFor(() => expect(post).toHaveBeenCalled());
    expect(post.mock.calls[0][1]).not.toHaveProperty("risk_approval");
  });

  it("says when no code has been set", async () => {
    risk = { ...risk, approvers: [] };
    newBill();
    await pressGive();
    expect(await screen.findByTestId("no-code")).toBeInTheDocument();
  });

  it("will not give a machine without a return day", async () => {
    newBill({ track_overdue: false });
    await waitFor(() => expect(screen.getByTestId("give-button")).toHaveTextContent("Which day?"));
    fireEvent.click(screen.getByTestId("give-button"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("call today", () => {
  it("puts each customer under what to do", async () => {
    const row = { phone: "0770000001", address: "12 Main St", owes: 4000, last_call: null, bills: [{ invoice_id: 5, owes: 4000, unpaid_days: 40, days_out: 40, late_days: 0, out: true }] };
    calls.customers = [{ ...row, customer_id: 1, name: "Ann", level: "red", days: 40, step: 30 }, { ...row, customer_id: 2, name: "Ben", level: "green", days: 1, step: 0 }];
    show(<CallTodayPage />);
    const top = within(await screen.findByTestId("call-group-30"));
    expect(top.getByText("Tell the owner. No new bills.")).toBeInTheDocument();
    expect(top.getByText("Ann")).toBeInTheDocument();
    expect(within(screen.getByTestId("call-group-0")).getByText("Ben")).toBeInTheDocument();
  });
  it("says when there is nobody", async () => {
    show(<CallTodayPage />);
    expect(await screen.findByText("Nobody to call today")).toBeInTheDocument();
  });
});

describe("new bill rules", () => {
  it("turns blocking on with one tap and refuses mixed-up days", async () => {
    put.mockResolvedValue({ data: { ...settings, mode: "off" } });
    show(<RiskSettingsPage />);
    fireEvent.click(await screen.findByTestId("mode-off"));
    await waitFor(() => expect(put).toHaveBeenCalledWith("/config/customer-risk", { mode: "off" }));
    fireEvent.change(screen.getByTestId("stopDays"), { target: { value: "10" } });
    expect(screen.getByText("Red must be more days than yellow")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });
});
