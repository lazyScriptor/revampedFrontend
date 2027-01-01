import { useFeature } from "@/features/plan/usePlan";
import { memo, useRef, useState } from "react";
import { periodCharge } from "../lib/lineCost";
import { Box } from "@mui/material";
import { api } from "@/lib/api";

import { usePosEquipmentCatalog, type CatalogEquipment } from "../hooks/usePosEquipmentCatalog";
import { useCategoryOptions } from "@/features/equipment/hooks/useCategoryHooks";
import { EquipmentCatalog, EquipmentSearchBar } from "./EquipmentCatalog";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { useRetailEnabled } from "@/features/retail/useRetailEnabled";
import { PosRetailLedgerHost } from "@/features/retail/pos/PosRetailLedgerHost";
import { usePosCartStore } from "../store/posCartStore";
import { HardwareBar } from "./newBill/Hardware";
import { RentalLine } from "./newBill/RentalLine";
import { useStableCallback } from "@/hooks/useStableCallback";
import { useHoldUnderFinger } from "./newBill/useHoldUnderFinger";

// ─── CartItem and calculateLineMath ───────────────────────────────────────────
// `track_overdue` controls whether late-fee tracking applies to this line.
// Default OFF — UI prompts opt-in via "+ Track overdue" chip. When off, the
// expected_return_date is set equal to borrow_date so calculateLineMath
// resolves cleanly to a single-day base fee (no NaN, no inflated tiered cost).
// Backend should treat `track_overdue === false` as "skip late-fee calc on
// return"; legacy lines without the field continue to behave as before.

export interface CartItem {
  cart_id: string;
  equipment_id: number;
  equipment_name: string;
  equipment_name_si?: string | null;
  image_url?: string | null;
  serial_number?: string | null;
  available_qty: number;
  is_bulk_item: boolean;
  borrow_quantity: number;
  borrow_date: string;
  expected_return_date: string;
  locked_base_price: number;
  locked_minimum_days: number;
  locked_extra_daily_rate: number;
  pricing_mode: "daily" | "tiered";
  track_overdue: boolean;
}

// ─── Local-timezone-safe date helpers ────────────────────────────────────────
// `new Date("YYYY-MM-DD")` parses as UTC midnight; getDate/setDate operate in
// LOCAL time. For users east of UTC (e.g. Sri Lanka, UTC+5:30) that asymmetry
// silently shifts dates by ±1 day when re-serialised. These helpers force
// everything through local-time construction + manual YYYY-MM-DD formatting so
// the same string comes out that the user sees in the date picker.

export const formatLocalDate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const todayLocalStr = () => formatLocalDate(new Date());

export const addDaysLocal = (dateStr: string, days: number) => {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return formatLocalDate(dt);
};

// Returns positive int when `a` is later than `b`, 0 when equal, negative when
// earlier. Date-only — no timezone drift.
export const compareDateStr = (a: string, b: string) => {
  if (!a || !b) return 0;
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return new Date(ay, am - 1, ad).getTime() - new Date(by, bm - 1, bd).getTime();
};

export const calculateLineMath = (item: CartItem, lng?: string) => {
  // Both dates parsed identically (UTC midnight via the "YYYY-MM-DD" form), so
  // subtraction yields a clean integer day count regardless of viewer's TZ.
  const start = new Date(item.borrow_date).getTime();
  const end = new Date(item.expected_return_date).getTime();
  let totalDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  if (totalDays < 1 || isNaN(totalDays)) totalDays = 1;

  const lineCost = periodCharge({
    base: item.locked_base_price,
    minDays: item.locked_minimum_days,
    rate: item.locked_extra_daily_rate,
    days: totalDays,
    qty: item.borrow_quantity,
  });
  const extraDays = Math.max(0, totalDays - Math.max(1, item.locked_minimum_days || 1));
  const calculationText =
    extraDays > 0
      ? i18n.t("invoices.PosLedgerPanel.calcBasePlusExtra", { count: extraDays, lng })
      : item.pricing_mode === "daily"
        ? i18n.t("invoices.PosLedgerPanel.calcDays", { count: totalDays, lng })
        : i18n.t("invoices.PosLedgerPanel.calcBaseCover", { days: item.locked_minimum_days, lng });

  return { totalDays, lineCost, calculationText };
};

// ─────────────────────────────────────────────────────────────────────────────

interface PosLedgerPanelProps {
  cartItems: CartItem[];
  setCartItems: React.Dispatch<React.SetStateAction<CartItem[]>>;
  showToast: (msg: string, severity?: "error" | "success" | "warning") => void;
}

function useRentalLedgerController({
  cartItems,
  setCartItems,
  showToast,
  onCustomEnter,
}: PosLedgerPanelProps & {
  /** true = handled; "codeOnly" = the Sell side is open, so a machine is added only by its exact code. */
  onCustomEnter?: () => boolean | "codeOnly";
}) {
  const { t } = useTranslation();
  const [inputValue, setInputValue] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [inStockOnly, setInStockOnly] = useState(true);
  const catalog = usePosEquipmentCatalog({
    search: inputValue,
    categoryId,
    inStockOnly,
    // the pictures are on screen all the time
    enabled: true,
  });
  const { data: categoryOptions = [] } = useCategoryOptions();

  const todayStr = todayLocalStr();

  // Adds one unit. The catalog stays open so several machines can be added in a row,
  // and the search text is kept so "drill" → three drills works without retyping.
  const handleAddEquipment = (equipment: CatalogEquipment) => {
    if (!equipment) return;
    if (equipment.available_qty <= 0) {
      showToast(t("invoices.PosLedgerPanel.thisItemIsCurrentlyOut"), "error");
      return;
    }
    const existingIndex = cartItems.findIndex((i) => i.equipment_id === equipment.equipment_id);
    if (existingIndex > -1) {
      const existing = cartItems[existingIndex];
      if (existing.is_bulk_item) {
        if (existing.borrow_quantity < equipment.available_qty) {
          updateItem(existing.cart_id, "borrow_quantity", existing.borrow_quantity + 1);
        } else {
          showToast(t("invoices.PosLedgerPanel.maxStockUnits", { available_qty: equipment.available_qty }), "warning");
        }
      } else {
        showToast(t("invoices.PosLedgerPanel.serializedItemAlreadyInOrder"), "error");
      }
      return;
    }

    const isDaily =
      Number(equipment.minimum_rental_days) <= 1 &&
      Number(equipment.base_rental_price) === Number(equipment.extra_daily_rate);

    const fallbackId = `cart-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const newItem: CartItem = {
      cart_id:
        typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : fallbackId,
      equipment_id: equipment.equipment_id,
      equipment_name: equipment.equipment_name,
      equipment_name_si: equipment.equipment_name_si,
      image_url: equipment.image_url ?? null,
      serial_number: equipment.serial_number ?? null,
      available_qty: equipment.available_qty || 1,
      is_bulk_item: equipment.is_bulk_item,
      borrow_quantity: 1,
      borrow_date: todayStr,
      // Off by default — expected_return_date == borrow_date keeps cost math
      // resolving to a single-day base fee until the user opts in.
      expected_return_date: todayStr,
      locked_base_price: Number(equipment.base_rental_price) || 0,
      locked_minimum_days: Number(equipment.minimum_rental_days) || 1,
      locked_extra_daily_rate: Number(equipment.extra_daily_rate) || 0,
      pricing_mode: isDaily ? "daily" : "tiered",
      track_overdue: false,
    };
    // Walk-in can't rent: hold the machine and ask for a named customer. It is added once one is
    // picked (see setSelectedCustomer in the cart store); cancelling the prompt drops it.
    if (usePosCartStore.getState().selectedCustomer?.is_walk_in) {
      const store = usePosCartStore.getState();
      if (store.pendingRental?.equipment_id === equipment.equipment_id && !equipment.is_bulk_item) {
        showToast(t("invoices.PosLedgerPanel.serializedItemAlreadyInOrder"), "error");
        return;
      }
      store.holdRentalForCustomer(newItem);
      return;
    }
    setCartItems((prev) => [...prev, newItem]);
  };

  const addFromTile = useStableCallback(handleAddEquipment);

  // Enter (or a barcode scanner's trailing Enter) adds the match when it is unambiguous.
  const handleSearchSubmit = () => {
    const custom = onCustomEnter?.();
    if (custom === true) return;
    // wait until the list really is the answer to what was typed — while a newer search is
    // in flight the old (placeholder) list is still on screen and must not be acted on
    if (catalog.isSettling || catalog.isFetching || catalog.isPlaceholderData || catalog.items.length !== 1) return;
    // with the Sell side open a machine is out of sight: only its exact code adds it
    if (custom === "codeOnly" && String(catalog.items[0].serial_number ?? "").toLowerCase() !== inputValue.trim().toLowerCase()) return;
    handleAddEquipment(catalog.items[0]);
    setInputValue("");
  };

  const clearCatalogFilters = () => {
    setInputValue("");
    setCategoryId(null);
    setInStockOnly(true);
  };

  const updateItem = (cartId: string, field: keyof CartItem, value: any) => {
    setCartItems((prev) =>
      prev.map((item) => (item.cart_id === cartId ? { ...item, [field]: value } : item))
    );
  };

  const updateItemBatch = (cartId: string, updates: Partial<CartItem>) => {
    setCartItems((prev) =>
      prev.map((item) => (item.cart_id === cartId ? { ...item, ...updates } : item))
    );
  };

  const removeItem = (cartId: string) => {
    setCartItems((prev) => prev.filter((i) => i.cart_id !== cartId));
  };

  const togglePricingMode = (item: CartItem) => {
    if (item.pricing_mode === "tiered") {
      updateItemBatch(item.cart_id, {
        pricing_mode: "daily",
        locked_extra_daily_rate: item.locked_base_price,
        locked_minimum_days: 1,
      });
    } else {
      updateItemBatch(item.cart_id, { pricing_mode: "tiered" });
    }
  };

  // Opt in: seed Due Back at borrow+1 day so the date picker has a sensible
  // starting value. Opt out: collapse Due Back back to borrow_date so the
  // cost math resolves to a single-day base fee.
  const toggleOverdueTracking = (item: CartItem) => {
    if (item.track_overdue) {
      updateItemBatch(item.cart_id, {
        track_overdue: false,
        expected_return_date: item.borrow_date,
      });
    } else {
      updateItemBatch(item.cart_id, {
        track_overdue: true,
        expected_return_date: addDaysLocal(item.borrow_date, 1),
      });
    }
  };

  const cartSubtotal = cartItems.reduce((t, i) => t + calculateLineMath(i).lineCost, 0);
  const cartQtyById = new Map(cartItems.map((i) => [i.equipment_id, i.borrow_quantity]));

  const renderRentalCards = () =>
    cartItems.map((item) => (
      <RentalLine
        key={item.cart_id}
        item={item}
        onUpdate={(field, value) => updateItem(item.cart_id, field, value)}
        onUpdateMany={(updates) => updateItemBatch(item.cart_id, updates)}
        onRemove={() => removeItem(item.cart_id)}
        onTogglePricing={() => togglePricingMode(item)}
        onToggleLate={() => toggleOverdueTracking(item)}
      />
    ));

  // A scanned machine code (the scanner keeps Enter to itself, so it never reaches the search box).
  const addMachineByCode = async (code: string) => {
    try {
      const body: any = await api.get("/equipment", { params: { search: code, limit: 5 } });
      const found = ((body?.data ?? body)?.equipment ?? []).find(
        (e: CatalogEquipment) => String(e.serial_number ?? "").toLowerCase() === code.trim().toLowerCase(),
      );
      if (found) handleAddEquipment(found);
      return !!found;
    } catch {
      return false;
    }
  };

  const renderRentalCatalog = () => (
    <EquipmentCatalog
      items={catalog.items}
      isLoading={catalog.isLoading}
      isFetching={catalog.isFetching || catalog.isSettling}
      isError={catalog.isError}
      onRetry={() => catalog.refetch()}
      hasNextPage={!!catalog.hasNextPage}
      isFetchingNextPage={catalog.isFetchingNextPage}
      fetchNextPage={() => catalog.fetchNextPage()}
      categories={categoryOptions}
      categoryId={categoryId}
      onCategoryChange={setCategoryId}
      inStockOnly={inStockOnly}
      onInStockChange={setInStockOnly}
      searching={inputValue.trim().length > 0}
      cartQtyById={cartQtyById}
      onAdd={addFromTile}
      onClearFilters={clearCatalogFilters}
    />
  );

  return {
    inputValue,
    setInputValue,
    catalog,
    handleSearchSubmit,
    addMachineByCode,
    cartSubtotal,
    renderRentalCards,
    renderRentalCatalog,
  };
}

/** The search and pictures: at least a screen high, so the column can always scroll enough. */
export const PICKER = { display: "flex", flexDirection: "column", gap: "10px", minHeight: "100%" } as const;

/** The scrolling body both kinds of ledger share. */
export const LEDGER_SCROLL = {
  position: "relative",
  flex: 1,
  minHeight: 0,
  overflowY: "auto",
  p: "12px",
  display: "flex",
  flexDirection: "column",
  gap: "10px",
  "& > *": { flexShrink: 0 },
} as const;

function RentalOnlyPosLedgerPanel({ cartItems, setCartItems, showToast }: PosLedgerPanelProps) {
  const state = useRentalLedgerController({ cartItems, setCartItems, showToast });
  const hold = useHoldUnderFinger(cartItems);
  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      <Box {...hold} sx={LEDGER_SCROLL}>
        {state.renderRentalCards()}
        <Box sx={PICKER}>
          <EquipmentSearchBar
            value={state.inputValue}
            onChange={state.setInputValue}
            loading={state.catalog.isSettling || state.catalog.isFetching}
            onSubmit={state.handleSearchSubmit}
          />
          {state.renderRentalCatalog()}
        </Box>
      </Box>
    </Box>
  );
}

function RetailAwarePosLedgerPanel({ cartItems, setCartItems, showToast }: PosLedgerPanelProps) {
  const customEnterRef = useRef<() => boolean | "codeOnly">(() => false);

  const state = useRentalLedgerController({
    cartItems,
    setCartItems,
    showToast,
    onCustomEnter: () => customEnterRef.current(),
  });

  const searchBar = (
    <EquipmentSearchBar
      value={state.inputValue}
      onChange={state.setInputValue}
      loading={state.catalog.isSettling || state.catalog.isFetching}
      onSubmit={state.handleSearchSubmit}
      scanAware
    />
  );

  return (
    <PosRetailLedgerHost
      searchBar={searchBar}
      inputValue={state.inputValue}
      setInputValue={state.setInputValue}
      rentalCount={cartItems.length}
      rentalSubtotal={state.cartSubtotal}
      renderRentalCatalog={state.renderRentalCatalog}
      rentalMatches={state.inputValue.trim() && !state.catalog.isSettling && !state.catalog.isPlaceholderData ? (state.catalog.total ?? state.catalog.items.length) : 0}
      addMachineByCode={state.addMachineByCode}
      rentalCards={state.renderRentalCards()}
      showToast={showToast}
      setRegisterEnterHandler={(fn) => {
        customEnterRef.current = fn;
      }}
    />
  );
}

export const PosLedgerPanel = memo(function PosLedgerPanel(props: PosLedgerPanelProps) {
  const retailEnabled = useRetailEnabled();
  const hardwareOn = useFeature("invoices.hardware");
  const hasHardware = usePosCartStore((s) => s.hardware.length > 0);
  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      <Box sx={{ flex: 1, minHeight: 0 }}>
        {retailEnabled ? <RetailAwarePosLedgerPanel {...props} /> : <RentalOnlyPosLedgerPanel {...props} />}
      </Box>
      {(hardwareOn || hasHardware) && <HardwareBar />}
    </Box>
  );
});
