import { create } from 'zustand';
import { api } from '@/lib/api';
import { datesOf, type Period } from '@/lib/dates';
import type { LayoutItem, GlobalFilters, WidgetDefinition } from '@/features/dashboard/types';
import { tk } from '@/i18n/marker';

const PERIODS: Period[] = ['month', 7, 30, 90];

/** The filters for a date button, with the dates it means today. */
const filtersFor = (period: Period, warehouseId: number | null = null): GlobalFilters => {
  const { from, to } = datesOf(period);
  return { period, startDate: from, endDate: to, warehouseId };
};

// ============================================================================
// FRONTEND SOURCE OF TRUTH & CANONICAL LAYOUT
// ============================================================================
const FRONTEND_WIDGET_CATALOG: WidgetDefinition[] = [
  { widget_key: 'revenue_kpi', display_name: tk('dashboard.widgetCatalog.revenue'), description: 'Total Revenue', required_permission: null, default_w: 1, default_h: 1, min_w: 1, min_h: 1 },
  { widget_key: 'net_profit_kpi', display_name: tk('dashboard.widgetCatalog.netProfit'), description: 'Net Profit', required_permission: null, default_w: 1, default_h: 1, min_w: 1, min_h: 1 },
  { widget_key: 'outstanding_debt_kpi', display_name: tk('dashboard.widgetCatalog.outstandingDebt'), description: 'Debt', required_permission: null, default_w: 1, default_h: 1, min_w: 1, min_h: 1 },
  { widget_key: 'active_rentals_kpi', display_name: tk('dashboard.widgetCatalog.activeRentals'), description: 'Rentals', required_permission: null, default_w: 1, default_h: 1, min_w: 1, min_h: 1 },
  { widget_key: 'revenue_trend_chart', display_name: tk('dashboard.widgetCatalog.revenueTrend'), description: 'Chart', required_permission: null, default_w: 2, default_h: 2, min_w: 2, min_h: 2 },
  { widget_key: 'utilization_sparkline', display_name: tk('dashboard.widgetCatalog.utilizationTrend'), description: 'Chart', required_permission: null, default_w: 2, default_h: 2, min_w: 2, min_h: 2 },
  { widget_key: 'returns_today', display_name: tk('dashboard.widgetCatalog.returnsToday'), description: 'Table', required_permission: null, default_w: 2, default_h: 3, min_w: 2, min_h: 2 },
  { widget_key: 'open_money', display_name: tk('dashboard.widgetCatalog.openMoney'), description: 'Open invoices owing money', required_permission: ['invoice:view', 'inventory_permission'], default_w: 2, default_h: 3, min_w: 2, min_h: 2 },
  { widget_key: 'open_returns', display_name: tk('dashboard.widgetCatalog.openReturns'), description: 'Open invoices with equipment out', required_permission: null, default_w: 2, default_h: 3, min_w: 2, min_h: 2 },
  { widget_key: 'maintenance_queue', display_name: tk('dashboard.widgetCatalog.maintenanceQueue'), description: 'Table', required_permission: null, default_w: 2, default_h: 3, min_w: 2, min_h: 2 },
];

const FRONTEND_DEFAULT_LAYOUT: LayoutItem[] = [
  { i: 'revenue_kpi', x: 0, y: 0, w: 1, h: 1 },
  { i: 'net_profit_kpi', x: 1, y: 0, w: 1, h: 1 },
  { i: 'outstanding_debt_kpi', x: 2, y: 0, w: 1, h: 1 },
  { i: 'active_rentals_kpi', x: 3, y: 0, w: 1, h: 1 },
  { i: 'revenue_trend_chart', x: 0, y: 1, w: 2, h: 2 },
  { i: 'utilization_sparkline', x: 2, y: 1, w: 2, h: 2 },
  { i: 'returns_today', x: 0, y: 3, w: 2, h: 3 },
  { i: 'open_money', x: 2, y: 3, w: 2, h: 3 },
  { i: 'open_returns', x: 0, y: 6, w: 2, h: 3 },
  { i: 'maintenance_queue', x: 2, y: 6, w: 2, h: 3 },
];

function collides(a: LayoutItem, b: LayoutItem): boolean {
  if (a.i === b.i) return false;
  if (a.x + a.w <= b.x) return false;
  if (a.x >= b.x + b.w) return false;
  if (a.y + a.h <= b.y) return false;
  if (a.y >= b.y + b.h) return false;
  return true;
}

function findFirstAvailableSlot(layout: LayoutItem[], w: number, h: number, cols = 4): { x: number; y: number } {
  const collidesWithAny = (box: LayoutItem) => layout.some((item) => collides(box, item));
  for (let y = 0; y < 100; y++) {
    for (let x = 0; x <= cols - w; x++) {
      const candidate: LayoutItem = { i: "__temp__", x, y, w, h };
      if (!collidesWithAny(candidate)) {
        return { x, y };
      }
    }
  }
  return { x: 0, y: 0 };
}

/**
 * Width is kept between 1 and 4 columns; height is preserved from user-resized layouts
 * (clamped between the widget's min_h and 12), falling back to the canonical height when absent.
 */
export function normalizeLayoutItem(item: LayoutItem): LayoutItem {
  const canonical = FRONTEND_DEFAULT_LAYOUT.find((d) => d.i === item.i);
  const catalogDef = FRONTEND_WIDGET_CATALOG.find((d) => d.widget_key === item.i);
  const minW = catalogDef?.min_w ?? 1;
  const minH = catalogDef?.min_h ?? 1;
  const w = Math.min(4, Math.max(minW, Math.round(Number(item.w) || canonical?.w || 1)));
  const rawH = Math.round(Number(item.h));
  const h = Number.isFinite(rawH) && rawH > 0
    ? Math.min(12, Math.max(minH, rawH))
    : (canonical?.h ?? minH);
  return { ...item, w, h, minW, minH };
}

export function compactAndPackLayout(rawItems: LayoutItem[]): LayoutItem[] {
  const items = rawItems.map(normalizeLayoutItem);
  // In the order they sit, so a dragged or newly added card stays where it was put.
  const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x);

  const packed: LayoutItem[] = [];
  for (const item of sorted) {
    const slot = findFirstAvailableSlot(packed, item.w, item.h, 4);
    packed.push({
      ...item,
      x: slot.x,
      y: slot.y,
    });
  }
  return packed;
}

let syncTimer: ReturnType<typeof setTimeout> | null = null;

/** The width and height a card is added with; the customise list shows the same width. */
export function addedSize(def: WidgetDefinition): { w: number; h: number } {
  const usual = FRONTEND_DEFAULT_LAYOUT.find((d) => d.i === def.widget_key);
  // Frontend sizes, not the catalog's: the server catalog is still in 12-column units.
  if (usual) return { w: usual.w, h: usual.h };
  const w = def.default_w >= 2 ? 2 : 1;
  return { w, h: w > 1 ? 3 : 1 };
}

interface DashboardStore {
  layout: LayoutItem[];
  globalFilters: GlobalFilters;
  widgetCatalog: WidgetDefinition[];
  isEditMode: boolean;
  isPanelOpen: boolean;
  isConfigLoaded: boolean;
  loadConfig: (config: { layout: LayoutItem[]; savedFilters: GlobalFilters | null; widgetCatalog: WidgetDefinition[] }) => void;
  setLayout: (layout: LayoutItem[]) => void;
  /** The last date button pressed. Saved for next time; typed dates are not. */
  savedPeriod: Period;
  setWarehouse: (warehouseId: number | null) => void;
  setPeriod: (period: Period) => void;
  setOwnDates: (startDate: string, endDate: string) => void;
  /** Moves the dates along when a new day has started (a shop tab stays open for days). */
  keepDatesCurrent: () => void;
  toggleWidget: (def: WidgetDefinition) => void;
  setWidgetWidth: (key: string, w: number) => void;
  toggleEditMode: () => void;
  closePanel: () => void;
  _debouncedSync: () => void;
}

export const useDashboardStore = create<DashboardStore>((set, get) => ({
  layout: [],
  globalFilters: filtersFor('month'),
  savedPeriod: 'month',
  widgetCatalog: [],
  isEditMode: false,
  isPanelOpen: false,
  isConfigLoaded: false,

  loadConfig: ({ layout, savedFilters, widgetCatalog }) => {
    // SECURITY FALLBACK: If backend catalog is empty/undefined, use our hardcoded frontend catalog
    const finalCatalog = widgetCatalog && widgetCatalog.length > 0 ? widgetCatalog : FRONTEND_WIDGET_CATALOG;

    // Detect old formatting
    const max_x = layout?.length ? Math.max(...layout.map(item => item.x)) : -1;
    const max_w = layout?.length ? Math.max(...layout.map(item => item.w)) : 0;
    const isOldFormat = !layout?.length || max_w > 4 || max_x < 2;

    const initialLayout = isOldFormat ? FRONTEND_DEFAULT_LAYOUT : layout;

    // Only the button is trusted, never saved dates: "30 days" once saved as dates stayed on the same
    // 30 days for weeks. Settings saved before that have no button and open on this month.
    const savedPeriod = PERIODS.find((p) => p === savedFilters?.period) ?? 'month';
    const now = get();
    // The settings are read again now and then; dates typed since then stay.
    const own = now.isConfigLoaded && now.globalFilters.period === 'own' ? now.globalFilters : null;

    set({
      layout: compactAndPackLayout(initialLayout),
      savedPeriod,
      globalFilters: own ?? filtersFor(savedPeriod, savedFilters?.warehouseId ?? null),
      widgetCatalog: finalCatalog,
      isConfigLoaded: true,
    });
  },

  setLayout: (layout) => {
    set({ layout });
    get()._debouncedSync();
  },

  setWarehouse: (warehouseId) => {
    set((state) => ({ globalFilters: { ...state.globalFilters, warehouseId } }));
    get()._debouncedSync();
  },

  setPeriod: (period) => {
    set((state) => ({ savedPeriod: period, globalFilters: filtersFor(period, state.globalFilters.warehouseId) }));
    get()._debouncedSync();
  },

  setOwnDates: (startDate, endDate) =>
    set((state) => ({ globalFilters: { ...state.globalFilters, period: 'own', startDate, endDate } })),

  keepDatesCurrent: () => {
    const { period, startDate, endDate, warehouseId } = get().globalFilters;
    if (!period || period === 'own') return;
    const next = filtersFor(period, warehouseId);
    if (next.startDate !== startDate || next.endDate !== endDate) set({ globalFilters: next });
  },

  toggleWidget: (def) => {
    const { layout } = get();
    const exists = layout.find((item) => item.i === def.widget_key);
    let newLayout: LayoutItem[];
    if (exists) {
      // Remove and compact remaining items so no empty holes remain
      const remaining = layout.filter((item) => item.i !== def.widget_key);
      newLayout = compactAndPackLayout(remaining);
    } else {
      // A new card goes at the end, so nothing the person has arranged moves.
      const size = addedSize(def);
      const end = [...layout].sort((p, q) => p.y - q.y || p.x - q.x).pop();
      let y = end?.y ?? 0;
      let x = end ? end.x + end.w : 0;
      const free = (cx: number, cy: number) =>
        cx + size.w <= 4 &&
        !layout.some((o) => cx < o.x + o.w && o.x < cx + size.w && cy < o.y + o.h && o.y < cy + size.h);
      while (!free(x, y)) {
        x += 1;
        if (x + size.w > 4) {
          x = 0;
          y += 1;
        }
      }
      newLayout = [...layout, { i: def.widget_key, x, y, ...size }];
    }
    set({ layout: newLayout });
    get()._debouncedSync();
  },

  setWidgetWidth: (key, w) => {
    const { layout } = get();
    const updated = layout.map((item) => (item.i === key ? { ...item, w } : item));
    set({ layout: compactAndPackLayout(updated) });
    get()._debouncedSync();
  },

  toggleEditMode: () =>
    set((state) => ({
      isEditMode: !state.isEditMode,
      isPanelOpen: !state.isEditMode, // entering edit → open panel; exiting → close panel
    })),

  closePanel: () => set({ isPanelOpen: false, isEditMode: false }),

  _debouncedSync: () => {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      const { layout, globalFilters, savedPeriod, isConfigLoaded } = get();
      if (!isConfigLoaded || layout.length === 0) return;
      try {
        await api.patch('/dashboard/preferences', { layout, filters: filtersFor(savedPeriod, globalFilters.warehouseId) });
      } catch { /* silent */ }
    }, 1500);
  },
}));