import type { QueryClient } from "@tanstack/react-query";
import { connectSocket, getSocket } from "@/lib/socket";
import { CATALOG_KEY } from "@/features/retail/catalog/useRetailCatalog";
import { STOCK_LEVELS_KEY } from "@/features/retail/stock/useStockLevels";

/**
 * The server sends `data:changed { topics, invoice_id?, customer_id? }` to every open screen of
 * the shop after any save (backend dataChangeNotifier). That lets the caches be long (customers,
 * the POS equipment list, the dashboard) and still never show stale stock or balances: only the
 * data that changed is refreshed. Notices are batched for a moment so a burst of saves causes
 * one refresh.
 */
export type DataTopic = "invoices" | "equipment" | "customers" | "dashboard" | "retail" | "stock";

/** While notices arrive the till's copies are trusted this long; without them they are asked every minute. */
export const CONNECTED_REFRESH_MS = 15 * 60_000;
export const DISCONNECTED_REFRESH_MS = 60_000;

export interface DataChangedNotice {
  topics?: DataTopic[];
  invoice_id?: number;
  customer_id?: number;
}

/** Dashboard parts that are lists people act on: reloaded at once. The charts wait for the button. */
const LIVE_DASHBOARD_PARTS = new Set(["open-invoices", "returns-today"]);

export const applyDataChanges = (qc: QueryClient, notices: DataChangedNotice[]) => {
  const topics = new Set(notices.flatMap((n) => n.topics ?? []));
  const invoiceIds = new Set(notices.map((n) => n.invoice_id).filter((id): id is number => Number.isFinite(id)));
  const customerIds = new Set(notices.map((n) => n.customer_id).filter((id): id is number => Number.isFinite(id)));

  if (topics.has("invoices")) {
    void qc.invalidateQueries({ queryKey: ["invoices"] });
    void qc.invalidateQueries({ queryKey: ["invoice-search"] });
    void qc.invalidateQueries({ queryKey: ["customer-invoices"] });
    void qc.invalidateQueries({ queryKey: ["customer-risk"] });
    void qc.invalidateQueries({ queryKey: ["activity"] });
    if (invoiceIds.size) for (const id of invoiceIds) void qc.invalidateQueries({ queryKey: ["invoice", id] });
    else void qc.invalidateQueries({ queryKey: ["invoice"] });
  }
  if (topics.has("equipment")) {
    // ["equipment", ...] covers the equipment page and the POS catalogue (["equipment", "pos-catalog"]).
    void qc.invalidateQueries({ queryKey: ["equipment"] });
    void qc.invalidateQueries({ queryKey: ["equipment-stats"] });
  }
  if (topics.has("customers")) {
    void qc.invalidateQueries({ queryKey: ["customers"] });
    void qc.invalidateQueries({ queryKey: ["customer-tiers"] });
    void qc.invalidateQueries({ queryKey: ["customer-stats"] });
    void qc.invalidateQueries({ queryKey: ["pos-customer-index"] });
    void qc.invalidateQueries({ queryKey: ["pos-customer-search"] });
    if (customerIds.size) for (const id of customerIds) void qc.invalidateQueries({ queryKey: ["customer", id] });
  }
  if (topics.has("retail")) {
    void qc.invalidateQueries({ queryKey: ["retail"] });
  } else if (topics.has("stock")) {
    void qc.invalidateQueries({ queryKey: STOCK_LEVELS_KEY });
    void qc.invalidateQueries({ queryKey: ["retail", "serials"] });
  }
  if (topics.has("dashboard")) {
    void qc.invalidateQueries({
      queryKey: ["dashboard"],
      predicate: (q) => LIVE_DASHBOARD_PARTS.has(String(q.queryKey[1])),
    });
    // Heavy charts: marked out of date only. The refresh button shows a dot; the next visit or a
    // press of the button reloads them.
    void qc.invalidateQueries({
      queryKey: ["dashboard"],
      predicate: (q) => q.queryKey[1] !== "config" && !LIVE_DASHBOARD_PARTS.has(String(q.queryKey[1])),
      refetchType: "none",
    });
  }
};

/** Asks for what changed in the goods list and the stock levels (both are change-only loads). */
export const refreshTillData = (qc: QueryClient) => {
  void qc.invalidateQueries({ queryKey: CATALOG_KEY });
  void qc.invalidateQueries({ queryKey: STOCK_LEVELS_KEY });
};

/** One change-only refresh of the copies restored from the device (those older than this start). */
export const refreshRestored = (qc: QueryClient, startedAt: number) => {
  for (const queryKey of [CATALOG_KEY, STOCK_LEVELS_KEY]) {
    const state = qc.getQueryState(queryKey);
    if (state?.data !== undefined && state.dataUpdatedAt < startedAt) void qc.invalidateQueries({ queryKey });
  }
};

/** Starts listening; returns a stop function. */
export const startRealtimeInvalidation = (qc: QueryClient, { delayMs = 400 } = {}) => {
  connectSocket();
  const socket = getSocket();
  let pending: DataChangedNotice[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  const onChange = (notice: DataChangedNotice) => {
    pending.push(notice ?? {});
    if (timer) return;
    timer = setTimeout(() => {
      const batch = pending;
      pending = [];
      timer = null;
      applyDataChanges(qc, batch);
    }, delayMs);
  };
  socket.on("data:changed", onChange);

  // Notices sent during a break are gone: catch up once when the line is back.
  let broken = false;
  const onBreak = () => {
    broken = true;
  };
  const onConnect = () => {
    if (!broken) return;
    broken = false;
    refreshTillData(qc);
    void qc.invalidateQueries({ queryKey: ["equipment", "pos-catalog"] });
  };
  socket.on("connect", onConnect);
  socket.on("disconnect", onBreak);
  socket.on("connect_error", onBreak);

  // In case a notice never comes: now and then while connected, every minute while not.
  // Only copies a screen is using are asked for; others are refreshed when next opened and old.
  let askedAt = Date.now();
  const tick = setInterval(() => {
    if (socket.connected && Date.now() - askedAt < CONNECTED_REFRESH_MS) return;
    askedAt = Date.now();
    void qc.refetchQueries({ queryKey: CATALOG_KEY, type: "active" });
    void qc.refetchQueries({ queryKey: STOCK_LEVELS_KEY, type: "active" });
  }, DISCONNECTED_REFRESH_MS);

  return () => {
    socket.off("data:changed", onChange);
    socket.off("connect", onConnect);
    socket.off("disconnect", onBreak);
    socket.off("connect_error", onBreak);
    clearInterval(tick);
    if (timer) clearTimeout(timer);
  };
};
