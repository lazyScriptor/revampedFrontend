import { useEffect, useRef } from "react";
import { Box, Button, Chip, CircularProgress, IconButton, InputBase, LinearProgress, Skeleton, Typography } from "@mui/material";
import { SearchProgress } from "@/components/ui/loading";
import { useTranslation } from "react-i18next";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";

import { Icon } from "@/components/ui/pictures";
import type { CatalogEquipment } from "../hooks/usePosEquipmentCatalog";
import { equipmentIcon } from "@/features/equipment/lib/equipmentVisual";
import { EquipmentCard } from "./EquipmentCard";

const chipSx = (selected: boolean) => ({
  flexShrink: 0,
  height: 44,
  borderRadius: "22px",
  fontWeight: 700,
  fontSize: 14,
  bgcolor: selected ? "secondary.main" : "surface.muted",
  color: selected ? "secondary.contrastText" : "text.primary",
  "& .MuiChip-icon": { color: "inherit", fontSize: 18 },
  "&:hover": { bgcolor: selected ? "secondary.main" : "surface.muted" },
});

// ─── Search bar ──────────────────────────────────────────────────────────────

interface EquipmentSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  loading: boolean;
  onSubmit: () => void;
  scanAware?: boolean;
}

export function EquipmentSearchBar({ value, onChange, loading, onSubmit, scanAware }: EquipmentSearchBarProps) {
  const { t } = useTranslation();
  return (
    <Box sx={{ position: "relative", minWidth: 0 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: "10px", height: 48, pl: "12px", pr: "2px", border: "1px solid", borderColor: "divider", borderRadius: "10px", bgcolor: "background.paper", color: "text.secondary", "&:focus-within": { borderColor: "text.primary" } }}>
        <Icon name="find" size={22} />
        <InputBase
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSubmit();
            } else if (e.key === "Escape") {
              onChange("");
            }
          }}
          placeholder={t("invoices.PosLedgerPanel.addEquipmentByNameOr")}
          slotProps={{
            input: {
              "aria-label": t("invoices.PosLedgerPanel.addEquipmentByNameOr"),
              enterKeyHint: "search",
              autoComplete: "off",
              ...(scanAware ? { "data-scan": "true" } : {}),
            } as any,
          }}
          sx={{ flex: 1, minWidth: 0, fontSize: 16, color: "text.primary" }}
        />
        {value && (
          <IconButton aria-label={t("common.clear")} onClick={() => onChange("")} sx={{ width: 44, height: 44 }}>
            <Icon name="x" size={18} />
          </IconButton>
        )}
      </Box>
      <SearchProgress active={loading} />
    </Box>
  );
}

// ─── Catalog ─────────────────────────────────────────────────────────────────

interface CategoryOption {
  category_id: number;
  category_name: string;
}

interface EquipmentCatalogProps {
  items: CatalogEquipment[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  onRetry: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
  categories: CategoryOption[];
  categoryId: number | null;
  onCategoryChange: (id: number | null) => void;
  inStockOnly: boolean;
  onInStockChange: (value: boolean) => void;
  searching: boolean;
  cartQtyById: Map<number, number>;
  onAdd: (item: CatalogEquipment) => void;
  onClearFilters: () => void;
  retailSection?: React.ReactNode;
}

/** The machine pictures, with their filters. It scrolls with the column around it. */
export function EquipmentCatalog(props: EquipmentCatalogProps) {
  const {
    items, isLoading, isFetching, isError, onRetry, hasNextPage, isFetchingNextPage, fetchNextPage,
    categories, categoryId, onCategoryChange, inStockOnly, onInStockChange, searching,
    cartQtyById, onAdd, onClearFilters, retailSection,
  } = props;
  const { t } = useTranslation();
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Endless scroll: pull the next page when the sentinel nears the bottom.
  useEffect(() => {
    const target = sentinelRef.current;
    if (!target || !hasNextPage || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && !isFetchingNextPage) fetchNextPage();
    });
    io.observe(target);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, items.length]);

  const filtersActive = categoryId !== null || searching || !inStockOnly;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, overflowX: "auto", p: "2px", scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
        <Chip
          clickable
          aria-pressed={inStockOnly && !searching}
          label={t("invoices.EquipmentCatalog.inStock")}
          onClick={() => onInStockChange(!inStockOnly)}
          disabled={searching}
          sx={chipSx(inStockOnly && !searching)}
        />
        {categories.length > 0 && <Box sx={{ width: "1px", height: 20, bgcolor: "divider", flexShrink: 0 }} />}
        {categories.length > 0 && (
          <Chip clickable aria-pressed={categoryId === null} label={t("common.all")} onClick={() => onCategoryChange(null)} sx={chipSx(categoryId === null)} />
        )}
        {categories.map((c) => {
          const CatIcon = equipmentIcon(c.category_name);
          return (
            <Chip
              key={c.category_id}
              clickable
              aria-pressed={categoryId === c.category_id}
              icon={<CatIcon />}
              label={c.category_name}
              onClick={() => onCategoryChange(categoryId === c.category_id ? null : c.category_id)}
              sx={chipSx(categoryId === c.category_id)}
            />
          );
        })}
      </Box>

      {isFetching && !isLoading && <LinearProgress sx={{ height: 2, mt: "-6px" }} />}

      {isLoading || (isFetching && items.length === 0 && !isError) ? (
        <TileGrid>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} variant="rectangular" animation="wave" sx={{ height: 150, borderRadius: "14px" }} />
          ))}
        </TileGrid>
      ) : items.length === 0 ? (
        retailSection && !isError ? (
          <Typography sx={{ fontSize: 13, color: "text.secondary" }}>{t("invoices.EquipmentCatalog.noResults")}</Typography>
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1.5, textAlign: "center", py: 3 }}>
            <Typography sx={{ fontWeight: 700, fontSize: 15 }}>
              {isError ? t("invoices.EquipmentCatalog.couldNotLoad") : t("invoices.EquipmentCatalog.noResults")}
            </Typography>
            {isError ? (
              <Button variant="outlined" color="secondary" onClick={onRetry} sx={{ minHeight: 44, borderRadius: "10px", fontWeight: 700 }}>
                {t("common.retry")}
              </Button>
            ) : (
              filtersActive && (
                <Button variant="outlined" color="secondary" onClick={onClearFilters} sx={{ minHeight: 44, borderRadius: "10px", fontWeight: 700 }}>
                  {t("invoices.EquipmentCatalog.clearFilters")}
                </Button>
              )
            )}
          </Box>
        )
      ) : (
        <>
          <TileGrid>
            {items.map((item) => (
              <EquipmentCard key={item.equipment_id} item={item} inCartQty={cartQtyById.get(item.equipment_id) ?? 0} onAdd={onAdd} />
            ))}
          </TileGrid>
          {hasNextPage && (
            <Box ref={sentinelRef} sx={{ display: "flex", justifyContent: "center" }}>
              {isFetchingNextPage ? (
                <CircularProgress size={22} />
              ) : (
                <IconButton aria-label={t("invoices.EquipmentCatalog.loadMore")} onClick={() => fetchNextPage()} sx={{ width: 44, height: 44, border: "1px solid", borderColor: "divider" }}>
                  <ExpandMoreIcon />
                </IconButton>
              )}
            </Box>
          )}
        </>
      )}
      {!isError && retailSection}
    </Box>
  );
}

// Never fewer than two tiles across, even in a narrow column.
function TileGrid({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(128px, calc(50% - 5px)), 1fr))", gap: "10px", p: "2px" }}>{children}</Box>
  );
}
