import { memo, useDeferredValue, useMemo } from "react";
import { useStableCallback } from "@/hooks/useStableCallback";
import { Box, ButtonBase, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/ui/pictures";
import { money } from "@/features/invoices/components/newBill/shared";
import type { CatalogProduct } from "../api/catalog.types";
import type { StockLevelsState } from "../stock/useStockLevels";
import { groupProducts, searchGroups, type ProductGroup } from "../catalog/catalogModel";
import { formatVariant } from "../catalog/names";
import { useRetailCatalog } from "../catalog/useRetailCatalog";
import { useRetailSettings } from "../hooks/useRetailSettings";
import { useStockLevels } from "../stock/useStockLevels";
import { resolveCatalogPrice, type CustomerPriceLevel } from "./posPricing";
import { inCartSx, ProductPicture, StockBadge, tileSx } from "./productTile";

interface Props {
  searchQuery: string;
  priceLevel: CustomerPriceLevel;
  warehouseId: number | null;
  cartQtyByProductId?: Map<number, number>;
  onAddProduct: (product: CatalogProduct) => void;
  onAddUnlisted: (prefill: string) => void;
}

interface TileProps extends Pick<StockLevelsState, "statusFor" | "qtyFor"> {
  group: ProductGroup;
  icon?: string | null;
  /** How many of each size are on the bill, as text ("0|2|0"), so an unchanged tile is not drawn again. */
  inCartKey: string;
  priceLevel: CustomerPriceLevel;
  showContractor: boolean;
  warehouseId: number | null;
  onAdd: (product: CatalogProduct) => void;
}

const SellTile = memo(function SellTile({ group: g, icon, inCartKey, priceLevel, showContractor, warehouseId, statusFor, qtyFor, onAdd }: TileProps) {
  const { t } = useTranslation();
  const inCartQty = inCartKey.split("|").map(Number);
  const showTierTag = showContractor && (priceLevel === "contractor" || priceLevel === "trade");
  const tierWord = priceLevel === "trade" ? t("retail.pos.tradePrice") : t("retail.pos.contractorPrice");
  const isFamily = g.familyId != null || g.products.length > 1;
  const lead = g.products[0];
  if (!lead) return null;
    const img = g.products.find((p) => p.image_url)?.image_url ?? null;

  if (!isFamily) {
    const { unit_price, price_source } = resolveCatalogPrice(lead, null, priceLevel, showContractor);
    const inCart = inCartQty[0];
    const unitName = lead.base_unit || "pcs";

    return (
      <Box
        role="button"
        tabIndex={0}
        data-testid={`sell-card-${lead.product_id}`}
        data-add
        onClick={() => onAdd(lead)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onAdd(lead);
          }
        }}
        sx={tileSx(inCart > 0)}
      >
        <Box sx={{ width: "100%", height: 84 }}>
          <ProductPicture imageUrl={img} icon={icon} seed={g.categoryId ?? lead.product_id} size="fill" />
        </Box>
        <Box sx={{ position: "absolute", top: 8, left: 8 }}>
          <StockBadge status={statusFor(lead, warehouseId)} qty={qtyFor(lead.product_id, warehouseId)} unit={unitName} />
        </Box>
        {inCart > 0 && <Box sx={{ position: "absolute", top: 36, right: 7, ...inCartSx }}>{inCart}</Box>}
        <Box sx={{ width: "100%", minWidth: 0, px: "6px", pt: "6px", pb: "8px" }}>
          <Box title={lead.name} sx={{ fontSize: 14, fontWeight: 700, lineHeight: 1.25, overflowWrap: "anywhere", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {lead.name}
          </Box>
          <Box sx={{ fontSize: 13, color: "text.secondary", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
            <Box component="span" sx={{ color: "text.primary", fontWeight: 800, whiteSpace: "nowrap" }}>
              Rs. {money(unit_price)}
            </Box>{" "}
            / {unitName}
          </Box>
          {showTierTag && price_source !== "retail" && (
            <Box sx={{ fontSize: 12, fontWeight: 800, color: "var(--gg-warn, #B45309)" }}>{price_source === "trade" ? t("retail.pos.tradePrice") : t("retail.pos.contractorPrice")}</Box>
          )}
        </Box>
      </Box>
    );
  }

  // One tile for a product with sizes: each size is its own button.
  return (
    <Box
      data-testid={`sell-family-${g.familyId ?? g.key}`}
      sx={{ gridColumn: "1 / -1", minWidth: 0, borderRadius: "14px", border: "1px solid", borderColor: "divider", bgcolor: "background.paper", p: "10px", display: "flex", flexDirection: "column", gap: "8px" }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <ProductPicture imageUrl={img} icon={icon} seed={g.categoryId ?? lead.product_id} size={56} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Box sx={{ fontSize: 15, fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" }}>{g.name}</Box>
          {(g.brandName || g.categoryPath) && <Box sx={{ fontSize: 13, color: "text.secondary" }}>{[g.brandName, g.categoryPath].filter(Boolean).join(" · ")}</Box>}
          {showTierTag && <Box sx={{ fontSize: 12, fontWeight: 800, color: "var(--gg-warn, #B45309)" }}>{tierWord}</Box>}
        </Box>
      </Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
        {g.products.map((p, i) => {
          const { unit_price } = resolveCatalogPrice(p, null, priceLevel, showContractor);
          const qty = qtyFor(p.product_id, warehouseId);
          const sizeLabel = formatVariant(p.variant_label, g.optionUnit) || p.name;
          const inCart = inCartQty[i];

          return (
            <ButtonBase
              key={p.product_id}
              focusRipple
              title={`${p.name} · Rs. ${money(unit_price)} (${qty} ${p.base_unit || "pcs"})`}
              onClick={() => onAdd(p)}
              data-testid={`size-chip-${p.product_id}`}
              data-add
              sx={{
                flexDirection: "column",
                minHeight: 44,
                minWidth: 76,
                px: "10px",
                py: "5px",
                gap: "2px",
                borderRadius: "10px",
                border: "2px solid",
                borderColor: inCart > 0 || g.matchedIds.has(p.product_id) ? "primary.main" : "divider",
                bgcolor: "surface.muted",
                fontVariantNumeric: "tabular-nums",
                "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" },
              }}
            >
              <Box component="span" sx={{ display: "flex", alignItems: "center", gap: "6px", fontSize: 14, fontWeight: 800 }}>
                {sizeLabel}
                {inCart > 0 && <Box component="span" sx={{ px: "6px", borderRadius: "9px", bgcolor: "primary.main", color: "primary.contrastText", fontSize: 13 }}>×{inCart}</Box>}
              </Box>
              <Box component="span" sx={{ fontSize: 13, fontWeight: 800, whiteSpace: "nowrap" }}>Rs. {money(unit_price)}</Box>
              <StockBadge status={statusFor(p, warehouseId)} qty={qty} unit={p.base_unit || "pcs"} />
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
});

export const SellCatalogGrid = memo(function SellCatalogGrid({
  searchQuery,
  priceLevel,
  warehouseId,
  cartQtyByProductId,
  onAddProduct,
  onAddUnlisted,
}: Props) {
  const { t } = useTranslation();
  const { catalog, index } = useRetailCatalog();
  const { settings } = useRetailSettings();
  const { statusFor, qtyFor } = useStockLevels(warehouseId);
  const showContractor = settings.showContractorPrice ?? true;

  // The typed letters show at once; the pictures follow when there is a moment.
  const query = useDeferredValue(searchQuery);
  const groups = useMemo(() => {
    const q = query.trim();
    if (q) return searchGroups(index, q, { limit: 40 });
    const active = catalog.products.filter((p) => p.is_active !== false);
    return groupProducts(active, index.ctx)
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 60);
  }, [query, index, catalog.products]);

  const add = useStableCallback(onAddProduct);

  const unlistedButton = (
    <ButtonBase
      focusRipple
      onClick={() => onAddUnlisted(searchQuery.trim())}
      sx={{ minHeight: 48, px: "14px", gap: "8px", borderRadius: "14px", border: "2px dashed", borderColor: "divider", fontWeight: 800, fontSize: 14, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" } }}
    >
      <Icon name="plus" size={20} />
      {t("retail.pos.addUnlistedBtn")}
    </ButtonBase>
  );

  if (groups.length === 0) {
    return (
      <Box data-testid="sell-empty-state" sx={{ minHeight: 160, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1.5, textAlign: "center", py: 3, px: 2 }}>
        <Box sx={{ color: "text.secondary" }}>
          <Icon name="find" size={32} />
        </Box>
        <Typography sx={{ fontSize: 14, color: "text.secondary", fontWeight: 600 }}>{t("retail.pos.noRetailMatches")}</Typography>
        {unlistedButton}
      </Box>
    );
  }

  return (
    <Box data-testid="sell-catalog-grid" sx={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(128px, calc(50% - 5px)), 1fr))", gap: "10px", p: "2px" }}>
        {groups.map((g) => (
          <SellTile
            key={g.key}
            group={g}
            icon={g.categoryId != null ? index.ctx.categories.get(g.categoryId)?.icon : undefined}
            inCartKey={g.products.map((p) => cartQtyByProductId?.get(p.product_id) ?? 0).join("|")}
            priceLevel={priceLevel}
            showContractor={showContractor}
            warehouseId={warehouseId}
            statusFor={statusFor}
            qtyFor={qtyFor}
            onAdd={add}
          />
        ))}
      </Box>

      {searchQuery.trim().length > 0 && <Box sx={{ display: "flex", justifyContent: "center" }}>{unlistedButton}</Box>}
    </Box>
  );
});
