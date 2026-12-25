import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider, focusManager } from "@tanstack/react-query";
import { ThemeProvider } from "@mui/material/styles";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { createAppTheme } from "@/app/theme";
import { signIn } from "./testUtils";

const net = vi.hoisted(() => ({ calls: [] as { url: string; params: any }[] }));
vi.mock("@/lib/api", () => {
  const answer = (url: string) => {
    const server_time = "2026-11-24T10:00:00Z";
    if (url === "/retail/pos/catalog") return { data: { server_time, products: [{ product_id: 1006, code: "HW-6", name: "Bit 6mm", sell_price: 160, base_unit: "pcs" }] } };
    if (url === "/retail/stock/levels") return { data: { server_time, levels: [{ product_id: 1006, warehouse_id: 1, qty_on_hand: 15, counted_at: server_time }] } };
    if (url === "/equipment") return { data: { equipment: [{ equipment_id: 901, equipment_name: "Concrete Mixer", available_qty: 2, is_bulk_item: false, base_rental_price: 3500, minimum_rental_days: 1, extra_daily_rate: 3500 }], currentPage: 1, totalPages: 1, total: 1 } };
    if (url === "/warehouses") return { data: { warehouses: [{ warehouse_id: 1, location_name: "Main Store" }] } };
    if (url === "/retail/settings") return { data: {} };
    // the shop has no categories, brands or shop words: an empty list is an answer
    return { data: [] };
  };
  return {
    api: {
      get: vi.fn(async (url: string, config?: any) => {
        net.calls.push({ url, params: config?.params });
        return answer(url);
      }),
      post: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    },
  };
});
vi.mock("@/features/retail/api/preferences.api", () => {
  const prefs: Record<string, unknown> = {};
  return {
    fetchUiPreferences: vi.fn(async () => ({ ...prefs })),
    putUiPreference: vi.fn(async (k: string, v: unknown) => {
      prefs[k] = v;
      return {};
    }),
  };
});

const socket = vi.hoisted(() => {
  const handlers = new Map<string, (p?: any) => void>();
  return {
    handlers,
    connected: true,
    on: (e: string, fn: (p?: any) => void) => handlers.set(e, fn),
    off: (e: string) => handlers.delete(e),
  };
});
vi.mock("@/lib/socket", () => ({ connectSocket: vi.fn(), getSocket: () => socket }));

import { PosLedgerPanel } from "@/features/invoices/components/PosLedgerPanel";
import { usePosCartStore } from "@/features/invoices/store/posCartStore";
import { refreshRestored, startRealtimeInvalidation } from "@/app/realtimeInvalidation";
import { lowerStockLevels, STOCK_LEVELS_KEY } from "../stock/useStockLevels";
import { CATALOG_KEY } from "../catalog/useRetailCatalog";

const count = (url: string) => net.calls.filter((c) => c.url === url).length;
const LISTS = ["/retail/pos/catalog", "/retail/stock/levels", "/retail/categories", "/retail/brands", "/retail/aliases", "/retail/settings", "/equipment", "/warehouses", "/categories"];
const counts = () => Object.fromEntries(LISTS.map((u) => [u, count(u)]));

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });
const page = (client: QueryClient) =>
  render(
    <QueryClientProvider client={client}>
      <ThemeProvider theme={createAppTheme()}>
        <PosLedgerPanel cartItems={[]} setCartItems={vi.fn()} showToast={vi.fn()} />
      </ThemeProvider>
    </QueryClientProvider>,
  );
const settle = async () => {
  await screen.findByText("Concrete Mixer");
  await waitFor(() => expect(count("/retail/stock/levels")).toBeGreaterThan(0));
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30));
  });
};

beforeEach(() => {
  net.calls.length = 0;
  socket.connected = true;
  usePosCartStore.getState().resetAll();
  signIn({ permissions: ["retail:view", "retail:sell"] });
});
afterEach(() => {
  focusManager.setFocused(undefined);
  vi.useRealTimers();
});

describe("till caching: nothing is asked twice", () => {
  it("loads once: switching sides, leaving and coming back and focusing ask nothing; notices ask only what changed", async () => {
    const client = newClient();
    const stop = startRealtimeInvalidation(client, { delayMs: 0 });
    const first = page(client);
    await settle();
    fireEvent.click(screen.getByRole("tab", { name: "Sell" }));
    await settle_sell();
    const initial = counts();
    for (const url of ["/retail/pos/catalog", "/retail/stock/levels", "/retail/categories", "/retail/brands", "/retail/aliases", "/equipment"]) {
      expect([url, initial[url]]).toEqual([url, 1]);
    }

    for (let i = 0; i < 5; i++) {
      fireEvent.click(screen.getByRole("tab", { name: "Rent" }));
      fireEvent.click(screen.getByRole("tab", { name: "Sell" }));
    }
    first.unmount();
    page(client);
    fireEvent.click(await screen.findByRole("tab", { name: "Sell" }));
    await screen.findByTestId("quick-pad");
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(counts()).toEqual(initial);

    // the server says stock moved: the levels only, and only what changed
    act(() => socket.handlers.get("data:changed")!({ topics: ["stock"] }));
    await waitFor(() => expect(count("/retail/stock/levels")).toBe(2));
    expect(net.calls.filter((c) => c.url === "/retail/stock/levels")[1].params).toEqual({ since: "2026-11-24T10:00:00Z" });
    expect(count("/retail/pos/catalog")).toBe(1);

    // a first connect is not a break
    act(() => socket.handlers.get("connect")!());
    expect(count("/retail/pos/catalog")).toBe(1);
    // back after a break: one of each
    act(() => {
      socket.handlers.get("disconnect")!();
      socket.handlers.get("connect")!();
    });
    await waitFor(() => expect(count("/retail/pos/catalog")).toBe(2));
    await waitFor(() => expect(count("/retail/stock/levels")).toBe(3));
    expect(net.calls.filter((c) => c.url === "/retail/pos/catalog")[1].params).toEqual({ since: "2026-11-24T10:00:00Z" });
    stop();
  });

  it("asks every minute only while notices cannot arrive, every 15 minutes while they can", async () => {
    const client = newClient();
    const spy = vi.spyOn(client, "refetchQueries");
    vi.useFakeTimers();
    const stop = startRealtimeInvalidation(client);
    await vi.advanceTimersByTimeAsync(14 * 60_000);
    expect(spy).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(spy).toHaveBeenCalledTimes(2);
    socket.connected = false;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(spy).toHaveBeenCalledTimes(4);
    stop();
  });

  it("brings copies restored from the device up to date once, and lowers sold stock at once", () => {
    const client = newClient();
    client.setQueryData(CATALOG_KEY, { products: [] }, { updatedAt: 1000 });
    client.setQueryData(STOCK_LEVELS_KEY, { serverTime: "t", levels: [{ product_id: 1006, warehouse_id: 1, qty_on_hand: 15 }] }, { updatedAt: 1000 });
    lowerStockLevels(client, [{ product_id: 1006, warehouse_id: 1, base_qty: 10 }]);
    expect((client.getQueryData(STOCK_LEVELS_KEY) as any).levels[0].qty_on_hand).toBe(5);
    expect(client.getQueryState(STOCK_LEVELS_KEY)!.dataUpdatedAt).toBe(1000);
    refreshRestored(client, 2000);
    expect(client.getQueryState(CATALOG_KEY)!.isInvalidated).toBe(true);
    expect(client.getQueryState(STOCK_LEVELS_KEY)!.isInvalidated).toBe(true);
  });
});

async function settle_sell() {
  await screen.findByTestId("quick-pad");
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30));
  });
}
