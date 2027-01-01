import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@/i18n";
import InvoicesRoute from "../Invoices";
import { usePosCartStore } from "@/features/invoices/store/posCartStore";
import { useAuthStore } from "@/stores/useAuthStore";

const post = vi.hoisted(() => vi.fn(async (..._args: any[]) => ({ data: { invoice: { invoice_id: 9 } } })));
vi.mock("@/lib/api", () => ({ api: { post, get: vi.fn(async () => ({})), put: vi.fn(), patch: vi.fn(), delete: vi.fn() } }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn(), useSearch: () => ({ mode: "dispatch" }) }));
vi.mock("@/features/invoices/components/PosCustomerPanel", async () => {
  const { usePosCartStore } = await import("@/features/invoices/store/posCartStore");
  return {
    PosCustomerPanel: () => (
      <button onClick={() => usePosCartStore.getState().setSelectedCustomer({ customer_id: 44, first_name: "Nimal", last_name: "Perera" })}>
        pick customer
      </button>
    ),
  };
});
vi.mock("@/features/invoices/components/InvoiceReceipt", () => ({ InvoiceReceipt: () => null }));
vi.mock("@/features/invoices/hooks/usePosEquipmentCatalog", async (o) => ({
  ...(await o<any>()),
  usePosEquipmentCatalog: () => ({
    items: [{ equipment_id: 3, equipment_name: "Hammer Drill", equipment_name_si: "ඩ්‍රිල්", serial_number: "EQ-3", image_url: null, available_qty: 4, is_bulk_item: true, base_rental_price: 1500, minimum_rental_days: 2, extra_daily_rate: 500 }],
    isLoading: false, isFetching: false, isError: false, isSettling: false, isPlaceholderData: false, hasNextPage: false, isFetchingNextPage: false, fetchNextPage: vi.fn(), refetch: vi.fn(),
  }),
}));
vi.mock("@/features/equipment/hooks/useCategoryHooks", () => ({ useCategoryOptions: () => ({ data: [] }) }));
vi.mock("@/features/retail/pos/PosRetailLedgerHost", () => ({ PosRetailLedgerHost: () => null }));
vi.mock("@/features/retail/pos/SaleCheckoutSection", () => ({ SaleCheckoutSection: () => null }));

const nimal = { customer_id: 44, first_name: "Nimal", last_name: "Perera" };
const renderRoute = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <InvoicesRoute />
    </QueryClientProvider>,
  );
const store = () => usePosCartStore.getState();
const addDrill = () => fireEvent.click(screen.getByRole("group", { name: "Hammer Drill" }));
const give = () => screen.getByTestId("give-button");
const column = (i: number) => within(screen.getByTestId(`pos-column-${i}`));
const columnState = (i: number) => screen.getByTestId(`pos-column-${i}`).querySelector("[data-state]")!.getAttribute("data-state");
const goods = (over: Record<string, unknown> = {}) =>
  ({ kind: "sale", cart_id: "s1", description: "Cable", qty: 1, base_qty: 1, unit_price: 100, line_total: 100, ...over }) as any;

beforeEach(() => {
  post.mockClear();
  act(() => store().resetAll());
  useAuthStore.setState({ user: { plan: { features: { retail: false } } } } as any);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("new bill: what is sent", () => {
  it("sends the same body as before the redesign for the same choices", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 9, 20, 10, 0));
    renderRoute();
    act(() => store().setSelectedCustomer(nimal));
    addDrill();
    addDrill();
    // due back 23 Oct: add a return date (tomorrow), then two more days
    fireEvent.click(screen.getByRole("button", { name: "Add a return date" }));
    fireEvent.click(screen.getByRole("button", { name: "days +" }));
    fireEvent.click(screen.getByRole("button", { name: "days +" }));
    fireEvent.click(screen.getByTestId("fee-transport"));
    fireEvent.change(screen.getByRole("textbox", { name: "Transport" }), { target: { value: "500" } });
    fireEvent.click(screen.getByTestId("fee-discount"));
    fireEvent.change(screen.getByRole("textbox", { name: "Discount" }), { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: "Regular customer" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Paid now" }), { target: { value: "1000" } });
    fireEvent.click(screen.getByRole("button", { name: "Card" }));
    fireEvent.click(screen.getByTestId("doc-tile-passport"));
    fireEvent.click(give());
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Give" }));
    await waitFor(() => expect(post).toHaveBeenCalled());

    // Recorded from the page as it was before the redesign.
    expect(post.mock.calls[0]).toEqual([
      "/invoices",
      {
        customer_id: 44,
        borrowed_on_behalf_of_customer_id: null,
        items: [
          {
            cart_id: expect.any(String),
            equipment_id: 3,
            equipment_name: "Hammer Drill",
            equipment_name_si: "ඩ්‍රිල්",
            image_url: null,
            serial_number: "EQ-3",
            available_qty: 4,
            is_bulk_item: true,
            borrow_quantity: 2,
            borrow_date: "2026-10-20",
            expected_return_date: "2026-10-23",
            locked_base_price: 1500,
            locked_minimum_days: 2,
            locked_extra_daily_rate: 500,
            pricing_mode: "tiered",
            track_overdue: true,
          },
        ],
        fees: {
          transport: 500,
          discount: 100,
          advance: 1000,
          discount_reason: { key: "regular_customer", note: "" },
          advance_payment_method: "Card",
        },
        held_document_type: "passport",
        discount_reason: { key: "regular_customer", note: "" },
      },
    ]);
  });
});

describe("new bill: no money taken", () => {
  it("only warns, and the bill still goes through", async () => {
    renderRoute();
    act(() => store().setSelectedCustomer(nimal));
    addDrill();
    fireEvent.click(give());
    const d = within(await screen.findByRole("dialog"));
    expect(d.getByTestId("nothing-paid")).toHaveTextContent("No money taken yet");
    fireEvent.click(d.getByRole("button", { name: "Give" }));
    await waitFor(() => expect(post).toHaveBeenCalled());
  });

  it("says nothing once money is taken", async () => {
    renderRoute();
    act(() => store().setSelectedCustomer(nimal));
    addDrill();
    fireEvent.change(screen.getByRole("textbox", { name: "Paid now" }), { target: { value: "500" } });
    fireEvent.click(give());
    await screen.findByRole("dialog");
    expect(screen.queryByTestId("nothing-paid")).toBeNull();
  });
});

describe("new bill: hardware", () => {
  it("adds it to the total and sends the names and amounts", async () => {
    renderRoute();
    act(() => store().setSelectedCustomer(nimal));
    addDrill();
    const before = Number(screen.getByTestId("checkout-total").textContent!.replace(/\D/g, ""));
    fireEvent.click(screen.getByTestId("hardware-bar"));
    const d = within(await screen.findByRole("dialog"));
    fireEvent.change(d.getByRole("textbox", { name: "Item name" }), { target: { value: "Cutting disc" } });
    fireEvent.change(d.getByRole("textbox", { name: "Amount" }), { target: { value: "700" } });
    fireEvent.click(d.getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByTestId("checkout-hardware")).toHaveTextContent("+700");
    expect(Number(screen.getByTestId("checkout-total").textContent!.replace(/\D/g, ""))).toBe(before + 700);
    fireEvent.click(give());
    const confirm = within(await screen.findByRole("dialog"));
    expect(confirm.getByTestId("confirm-hardware")).toHaveTextContent("Cutting discItem 1700");
    fireEvent.click(confirm.getByRole("button", { name: "Give" }));
    await waitFor(() => expect(post).toHaveBeenCalled());
    expect(post.mock.calls[0][1]).toMatchObject({ hardware_items: [{ name: "Cutting disc", amount: 700 }], items: [{ equipment_id: 3 }] });
    await waitFor(() => expect(store().hardware).toEqual([]));
  });

  it("hardware alone still asks for a machine", () => {
    renderRoute();
    act(() => {
      store().setSelectedCustomer(nimal);
      store().addHardware({ name: "Rope", amount: 50 });
    });
    expect(give()).toHaveAttribute("aria-disabled", "true");
    expect(give()).toHaveTextContent("What?");
  });
});

describe("new bill: why Give is grey", () => {
  const press = () => {
    expect(give()).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(give());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  };
  const told = (word: string, reason: string | RegExp) => {
    expect(give()).toHaveTextContent(word);
    press();
    expect(column(2).getByRole("status")).toHaveTextContent(reason);
  };

  it("no customer", () => {
    renderRoute();
    told("Who?", "Select a client to enable");
  });

  it("a blacklisted customer cannot be given", () => {
    renderRoute();
    act(() => store().setSelectedCustomer({ ...nimal, status: "Blacklisted" }));
    addDrill();
    told("Who?", "Do not give");
  });

  it("nothing picked", () => {
    renderRoute();
    act(() => store().setSelectedCustomer(nimal));
    told("What?", /add equipment/i);
  });

  it("walk-in with machines and goods, then goods short of stock or serials", () => {
    useAuthStore.setState({ user: { plan: { features: { retail: true } } } } as any);
    renderRoute();
    act(() => {
      store().setSelectedCustomer({ customer_id: 999, first_name: "Walk-in", is_walk_in: true });
      store().setRentalLines([
        { cart_id: "r1", equipment_id: 3, equipment_name: "Hammer Drill", available_qty: 4, is_bulk_item: true, borrow_quantity: 1, borrow_date: "2026-10-20", expected_return_date: "2026-10-21", locked_base_price: 1500, locked_minimum_days: 1, locked_extra_daily_rate: 500, pricing_mode: "tiered", track_overdue: true },
      ]);
      store().addSaleLine(goods({ out_of_stock: true }));
    });
    told("Who?", /customer/i);
    act(() => store().setSelectedCustomer(nimal));
    told("What?", /stock/i);
    act(() => store().setSaleLines([goods({ tracking: "serial", serials: [] })]));
    told("What?", /serial/i);
  });

  it("a discount needs a reason", () => {
    renderRoute();
    act(() => store().setSelectedCustomer(nimal));
    addDrill();
    fireEvent.click(screen.getByTestId("fee-discount"));
    fireEvent.click(within(screen.getByTestId("fee-editor-discount")).getByRole("button", { name: "+100" }));
    told("Why?", /reason/i);
    fireEvent.click(screen.getByRole("button", { name: "Regular customer" }));
    expect(give()).not.toHaveAttribute("aria-disabled");
    expect(give()).toHaveTextContent("Give");
  });
});

describe("new bill: columns", () => {
  it("marks the column to do now and ticks the finished ones", () => {
    renderRoute();
    expect([0, 1, 2].map(columnState)).toEqual(["now", "idle", "idle"]);
    act(() => store().setSelectedCustomer(nimal));
    expect([0, 1, 2].map(columnState)).toEqual(["done", "now", "idle"]);
    addDrill();
    expect([0, 1, 2].map(columnState)).toEqual(["done", "idle", "now"]);
    // the What column says how many instead of ticking
    expect(screen.getByTestId("order-count")).toHaveTextContent("1");
  });

  it("shows paid and left before any money is taken, so the notes do not move", () => {
    renderRoute();
    expect(screen.queryByTestId("checkout-balance")).toBeNull();
    act(() => store().setSelectedCustomer(nimal));
    addDrill();
    expect(store().fees.advance).toBe(0);
    expect(screen.getByTestId("checkout-balance")).toHaveTextContent("Left to pay1,500");
  });

  it("uses the wallet for the paid-now amount", () => {
    renderRoute();
    act(() => store().setSelectedCustomer({ ...nimal, deposit_balance: 1000 }));
    addDrill();
    fireEvent.click(screen.getByRole("button", { name: "Wallet 1,000" }));
    expect(store().fees).toMatchObject({ advance: 1000, advance_payment_method: "WalletDeposit" });
    expect(screen.getByTestId("checkout-balance")).toHaveTextContent("Left to pay500");
  });

  it("never adds cash onto wallet money, and a second tap takes the wallet off", () => {
    renderRoute();
    act(() => store().setSelectedCustomer({ ...nimal, deposit_balance: 740 }));
    addDrill();
    const wallet = () => screen.getByRole("button", { name: "Wallet 740" });
    fireEvent.click(wallet());
    expect(store().fees).toMatchObject({ advance: 740, advance_payment_method: "WalletDeposit" });
    // the box is for money handed over, so it starts empty
    expect(screen.getByRole("textbox", { name: "Paid now" })).toHaveValue("");
    fireEvent.click(screen.getByRole("button", { name: "+100" }));
    expect(store().fees).toMatchObject({ advance: 100, advance_payment_method: "Cash" });

    fireEvent.click(wallet());
    fireEvent.change(screen.getByRole("textbox", { name: "Paid now" }), { target: { value: "5" } });
    expect(store().fees).toMatchObject({ advance: 5, advance_payment_method: "Cash" });

    fireEvent.click(wallet());
    fireEvent.click(wallet());
    expect(wallet()).toHaveAttribute("aria-pressed", "false");
    expect(store().fees).toMatchObject({ advance: 0, advance_payment_method: "Cash" });
  });

  it("keeps the tapped picture under the finger when the order above it grows", () => {
    renderRoute();
    const scroller = document.querySelector("[data-ledger-scroll]") as HTMLElement;
    Object.defineProperty(scroller, "scrollTop", { value: 0, writable: true });
    const tile = screen.getByRole("group", { name: "Hammer Drill" });
    const tops = [100, 480];
    tile.getBoundingClientRect = () => ({ top: tops.shift() ?? 480 }) as DOMRect;
    fireEvent.click(tile);
    expect(scroller.scrollTop).toBe(380);
    // a change on the order line itself scrolls nothing
    fireEvent.click(screen.getByRole("button", { name: "Qty +" }));
    expect(scroller.scrollTop).toBe(380);
  });

  it("clears the order from the What column", () => {
    renderRoute();
    addDrill();
    fireEvent.click(column(1).getByRole("button", { name: "Clear Cart" }));
    fireEvent.click(screen.getByRole("button", { name: /clear everything/i }));
    expect(store().lines).toEqual([]);
  });

  it("on a phone moves to What after a customer is picked, and Give stays one tap away", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("959.95"), media: query, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} }));
    renderRoute();
    expect(screen.queryByTestId("pos-column-1")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "pick customer" }));
    expect(screen.getByTestId("pos-column-1")).toBeInTheDocument();
    expect(screen.getByTestId("pane-badge-0")).toHaveTextContent("✓");
    addDrill();
    expect(screen.getByTestId("pane-badge-1")).toHaveTextContent("1");
    fireEvent.click(within(screen.getByRole("navigation")).getByRole("button", { name: "How much?" }));
    expect(give()).toHaveTextContent("Give");
  });
});
