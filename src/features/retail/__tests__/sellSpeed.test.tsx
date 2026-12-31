import { fireEvent, render, renderHook, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, expect, it, vi } from "vitest";
import "@/i18n";
import { useAuthStore } from "@/stores/useAuthStore";
import { usePosCartStore } from "@/features/invoices/store/posCartStore";
import { CATALOG_KEY, useRetailCatalog } from "../catalog/useRetailCatalog";
import { STOCK_LEVELS_KEY, useStockLevels } from "../stock/useStockLevels";
import { SellCatalogGrid } from "../pos/SellCatalogGrid";

const badge = vi.hoisted(() => vi.fn());
vi.mock("../pos/productTile", async (o) => ({ ...(await o<any>()), StockBadge: (p: any) => (badge(), <i>{p.qty}</i>) }));
vi.mock("@/lib/api", () => ({ api: { get: vi.fn(() => new Promise(() => {})), post: vi.fn(), put: vi.fn() } }));

const product = (id: number, over = {}) => ({ product_id: id, name: `Item ${id}`, code: `I${id}`, sell_price: 100 * id, base_unit: "pcs", tracking: "counted", is_active: true, category_id: null, brand_id: null, family_id: null, ...over });
let qc: QueryClient;
const wrapper = ({ children }: any) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;

beforeEach(() => {
  badge.mockClear();
  qc = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  qc.setQueryData(CATALOG_KEY, { serverTime: "x", products: [1, 2, 3].map((i) => product(i)), categories: [{ category_id: 1, name: "C", parent_id: null }], brands: [{ brand_id: 1, name: "B" }], families: [], aliases: [{ term: "a", means: "b" }] } as any);
  qc.setQueryData(STOCK_LEVELS_KEY, { serverTime: "x", levels: [1, 2, 3].map((i) => ({ product_id: i, warehouse_id: 1, qty_on_hand: 5 * i })) } as any);
  useAuthStore.setState({ user: { is_admin: true, permissions: ["retail:view"], plan: { features: { retail: true } } }, hasPermission: () => true } as any);
});

it("every reader shares one search list, and a changed catalogue makes a new one", () => {
  const a = renderHook(() => useRetailCatalog(), { wrapper });
  const b = renderHook(() => useRetailCatalog(), { wrapper });
  expect(b.result.current.index).toBe(a.result.current.index);
  expect(a.result.current.index.byId.size).toBe(3);
  qc.setQueryData(CATALOG_KEY, (p: any) => ({ ...p, products: [...p.products, product(4)] }));
  const c = renderHook(() => useRetailCatalog(), { wrapper });
  expect(c.result.current.index.byId.size).toBe(4);
});

it("stock numbers follow a sale", () => {
  const read = () => renderHook(() => useStockLevels(1), { wrapper }).result.current.qtyFor(2, 1);
  expect(read()).toBe(10);
  qc.setQueryData(STOCK_LEVELS_KEY, (p: any) => ({ ...p, levels: p.levels.map((l: any) => ({ ...l, qty_on_hand: l.qty_on_hand - 1 })) }));
  expect(read()).toBe(9);
});

it("adding an item draws only that tile again, and a tap runs the latest action", () => {
  const first = vi.fn();
  const latest = vi.fn();
  const grid = (inCart: Map<number, number>, onAdd: any) => <SellCatalogGrid searchQuery="" priceLevel="retail" warehouseId={1} cartQtyByProductId={inCart} onAddProduct={onAdd} onAddUnlisted={() => {}} />;
  const view = render(grid(new Map(), first), { wrapper });
  expect(badge).toHaveBeenCalledTimes(3);
  badge.mockClear();
  view.rerender(grid(new Map([[2, 1]]), latest));
  expect(badge).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByTestId("sell-card-3"));
  expect(first).not.toHaveBeenCalled();
  expect(latest).toHaveBeenCalledWith(expect.objectContaining({ product_id: 3 }));
});

it("prices that did not change leave the bill untouched", () => {
  const line = { kind: "sale", cart_id: "a", line_kind: "item", product_id: 1, description: "Item 1", qty: 1, base_qty: 1, unit_factor: 1, unit_id: null, unit_price: 100, catalog_unit_price: 100, price_source: "retail", line_discount: 0, line_total: 100 } as any;
  usePosCartStore.setState({ lines: [line] });
  const before = usePosCartStore.getState().lines;
  usePosCartStore.getState().applyCustomerPriceLevel(new Map([[1, product(1) as any]]), "retail");
  expect(usePosCartStore.getState().lines).toBe(before);
  usePosCartStore.getState().applyCustomerPriceLevel(new Map([[1, product(1, { sell_price: 120 }) as any]]), "retail");
  expect(usePosCartStore.getState().lines[0]).toMatchObject({ unit_price: 120, line_total: 120 });
});

it("the thin loading line does not move while nothing is loading", async () => {
  const { SearchProgress } = await import("@/components/ui/loading");
  const view = render(<SearchProgress active={false} delayMs={0} />);
  expect(view.container.querySelector("[role=progressbar]")).toBeNull();
  view.rerender(<SearchProgress active delayMs={0} />);
  await vi.waitFor(() => expect(view.container.querySelector("[role=progressbar]")).not.toBeNull());
  view.rerender(<SearchProgress active={false} delayMs={0} />);
  expect(view.container.querySelector("[role=progressbar]")).toBeNull();
});
