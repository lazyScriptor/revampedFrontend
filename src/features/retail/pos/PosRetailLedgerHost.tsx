import { memo, useEffect, useMemo, useState, type ReactNode } from "react";
import { useStableCallback } from "@/hooks/useStableCallback";
import { Box, Button, Tab, Tabs } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "@/components/ui/pictures";
import { LEDGER_SCROLL, PICKER } from "@/features/invoices/components/PosLedgerPanel";
import { useHoldUnderFinger } from "@/features/invoices/components/newBill/useHoldUnderFinger";
import { usePosCartStore, selectSaleLines, selectSaleSubtotal, type SaleCartLine } from "@/features/invoices/store/posCartStore";
import { lookupProduct } from "../api/catalog.api";
import type { CatalogProduct, CatalogUnit } from "../api/catalog.types";
import { lookupLocal, searchGroups } from "../catalog/catalogModel";
import { useScanDetector } from "../catalog/scanDetector";
import { useRetailCatalog } from "../catalog/useRetailCatalog";
import { useRetailSettings } from "../hooks/useRetailSettings";
import { useStockLevels } from "../stock/useStockLevels";
import { buildSaleLineFromProduct, customerPriceLevel } from "./posPricing";
import { PosQuickPad } from "./PosQuickPad";
import { SaleCartLineRow } from "./SaleCartLineRow";
import { SellCatalogGrid } from "./SellCatalogGrid";
import { SundryDialog } from "./SundryDialog";
import { UnlistedItemDialog } from "./UnlistedItemDialog";

export type PosCatalogTab = "rent" | "sell";

interface Props {
  searchBar: ReactNode;
  inputValue: string;
  setInputValue: (v: string) => void;
  rentalCount: number;
  rentalSubtotal: number;
  renderRentalCatalog: () => ReactNode;
  /** The rental line cards. */
  rentalCards?: ReactNode;
  showToast: (msg: string, severity?: "error" | "success" | "warning") => void;
  setRegisterEnterHandler?: (fn: () => boolean | "codeOnly") => void;
  /** Machines the typed search finds (0 while nothing is typed or the answer is on its way). */
  rentalMatches?: number;
  /** A scanned code that is a machine's own: adds it. */
  addMachineByCode?: (code: string) => Promise<boolean>;
}

/** One goods line; it is drawn again only when that line or the customer changes. */
const SaleLine = memo(function SaleLine({ line, selectedCustomer }: { line: SaleCartLine; selectedCustomer: any | null }) {
  const update = usePosCartStore((s) => s.updateSaleLine);
  const remove = usePosCartStore((s) => s.removeSaleLine);
  return <SaleCartLineRow line={line} selectedCustomer={selectedCustomer} onUpdate={(patch) => update(line.cart_id, patch)} onRemove={() => remove(line.cart_id)} />;
});

function CartGroupHeader({ icon, label, count, total, testId }: { icon: IconName; label: string; count: number; total: number; testId: string }) {
  return (
    <Box data-testid={testId} sx={{ display: "flex", alignItems: "center", gap: "8px", px: "4px", fontSize: 14, fontWeight: 800, flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>
      <Icon name={icon} size={18} />
      <span>{label}</span>
      <Box component="span" sx={{ color: "text.secondary" }}>{count}</Box>
      <Box component="span" sx={{ ml: "auto" }}>Rs. {total.toLocaleString()}</Box>
    </Box>
  );
}

export function PosRetailLedgerHost({
  searchBar,
  inputValue,
  setInputValue,
  rentalCount,
  rentalSubtotal,
  renderRentalCatalog,
  rentalCards,
  showToast,
  setRegisterEnterHandler,
  rentalMatches = 0,
  addMachineByCode,
}: Props) {
  const { t } = useTranslation();
  // Rent on every open; the choice is never saved.
  const [catalogTab, setCatalogTab] = useState<PosCatalogTab>("rent");
  const { index } = useRetailCatalog();
  const { settings } = useRetailSettings();
  const { warehouseId } = useStockLevels();

  const selectedCustomer = usePosCartStore((s) => s.selectedCustomer);
  const lines = usePosCartStore((s) => s.lines);
  const addSaleLine = usePosCartStore((s) => s.addSaleLine);
  const applyCustomerPriceLevel = usePosCartStore((s) => s.applyCustomerPriceLevel);

  const saleLines = useMemo(() => selectSaleLines(lines), [lines]);
  const saleSubtotal = useMemo(() => selectSaleSubtotal(lines), [lines]);
  const priceLevel = customerPriceLevel(selectedCustomer);
  const showContractor = settings.showContractorPrice ?? true;

  const [unlistedOpen, setUnlistedOpen] = useState(false);
  const [unlistedPrefill, setUnlistedPrefill] = useState("");
  const [unlistedBarcode, setUnlistedBarcode] = useState<string | null>(null);
  const [sundryOpen, setSundryOpen] = useState(false);

  // Reprice non-manual sale lines automatically when customer price level changes (e.g. contractor/trade).
  useEffect(() => {
    if (index.byId.size > 0) {
      applyCustomerPriceLevel(index.byId, priceLevel, showContractor);
    }
  }, [selectedCustomer?.customer_id, selectedCustomer?.price_level, showContractor, index.byId, priceLevel, applyCustomerPriceLevel]);

  const handleAddProduct = (product: CatalogProduct, qty = 1, unit?: CatalogUnit | null, scannedBarcode?: string | null) => {
    addSaleLine(
      buildSaleLineFromProduct(product, {
        unit: unit ?? null,
        warehouseId,
        priceLevel,
        showContractorPrice: showContractor,
        qty,
        scannedBarcode: scannedBarcode ?? null,
      }),
    );
  };

  const handleAddCustomLine = (line: SaleCartLine) => {
    addSaleLine(line);
  };

  const openUnlisted = (prefill = "", barcode: string | null = null) => {
    setUnlistedPrefill(prefill);
    setUnlistedBarcode(barcode);
    setUnlistedOpen(true);
  };

  // Scanner anywhere on POS dispatch (including [data-scan] search bar): add item/pack at once or prompt Unlisted.
  useScanDetector((code) => {
    void (async () => {
      if (inputValue === code || inputValue.endsWith(code)) {
        setInputValue("");
      }
      const local = lookupLocal(index, code);
      if (local) {
        const unit = local.unit_id != null
          ? local.product.units?.find((u) => u.unit_id === local.unit_id) ?? null
          : null;
        handleAddProduct(local.product, 1, unit, code);
        showToast(
          t("retail.pos.scannedAdded", { name: unit ? `${local.product.name} (${unit.unit_name})` : local.product.name }),
          "success",
        );
        return;
      }
      try {
        const remote = await lookupProduct(code);
        if (remote?.product) {
          handleAddProduct(remote.product, 1, remote.unit ?? null, code);
          showToast(
            t("retail.pos.scannedAdded", {
              name: remote.unit ? `${remote.product.name} (${remote.unit.unit_name})` : remote.product.name,
            }),
            "success",
          );
          return;
        }
      } catch {
        // Ignore lookup error and offer unlisted entry with the scanned code.
      }
      if (await addMachineByCode?.(code)) return;
      openUnlisted("", code);
    })();
  });

  // Enter: on Sell a single match is added; on Rent an exact barcode or code of an item still adds it.
  useEffect(() => {
    if (!setRegisterEnterHandler) return;
    setRegisterEnterHandler(() => {
      const q = inputValue.trim();
      if (catalogTab === "sell") {
        const groups = searchGroups(index, q);
        if (groups.length === 1 && groups[0].products.length === 1) {
          handleAddProduct(groups[0].products[0], 1);
          setInputValue("");
          return true;
        }
        return "codeOnly";
      }
      const hit = q ? lookupLocal(index, q) : null;
      if (!hit) return false;
      handleAddProduct(hit.product, 1, hit.unit_id != null ? (hit.product.units?.find((u) => u.unit_id === hit.unit_id) ?? null) : null, q);
      setInputValue("");
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogTab, inputValue, index, rentalCount, priceLevel, warehouseId]);

  const sellMatches = useMemo(() => {
    const q = inputValue.trim();
    if (!q || catalogTab === "sell") return 0;
    return searchGroups(index, q, { limit: 40 }).reduce((n, g) => n + (g.matchedIds.size || g.products.length), 0);
  }, [inputValue, catalogTab, index]);
  const elsewhere = catalogTab === "rent" ? sellMatches : inputValue.trim() ? rentalMatches : 0;

  const cartQtyByProductId = useMemo(() => {
    const map = new Map<number, number>();
    for (const l of saleLines) {
      if (l.product_id != null) {
        map.set(l.product_id, (map.get(l.product_id) ?? 0) + l.qty);
      }
    }
    return map;
  }, [saleLines]);

  const addOne = useStableCallback((p: CatalogProduct) => handleAddProduct(p, 1));
  const addMany = useStableCallback((p: CatalogProduct, qty: number) => handleAddProduct(p, qty));
  const addUnlisted = useStableCallback((prefill: string) => openUnlisted(prefill, null));

  const sellSection = (
    <SellCatalogGrid
      searchQuery={inputValue}
      priceLevel={priceLevel}
      warehouseId={warehouseId}
      cartQtyByProductId={cartQtyByProductId}
      onAddProduct={addOne}
      onAddUnlisted={addUnlisted}
    />
  );

  const hold = useHoldUnderFinger(lines);

  const goods = saleLines.map((line) => (
    <SaleLine key={line.cart_id} line={line} selectedCustomer={selectedCustomer} />
  ));
  const mixed = saleLines.length > 0 && rentalCount > 0;
  const smallButton = { minHeight: 44, borderRadius: "10px", fontWeight: 800, fontSize: 14, textTransform: "none" } as const;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      <Box {...hold} sx={LEDGER_SCROLL}>
        {mixed ? (
          <Box data-testid="mixed-cart" sx={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <CartGroupHeader testId="cart-group-rent" icon="what" label={t("retail.pos.groupRent")} count={rentalCount} total={rentalSubtotal} />
            {rentalCards}
            <CartGroupHeader testId="cart-group-items" icon="basket" label={t("retail.pos.groupItems")} count={saleLines.length} total={saleSubtotal} />
            {goods}
          </Box>
        ) : saleLines.length > 0 ? (
          goods
        ) : (
          rentalCards
        )}

        <Box sx={PICKER}>
          {searchBar}
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
          <Tabs
            value={catalogTab}
            onChange={(_, v: PosCatalogTab) => setCatalogTab(v)}
            sx={{
              minHeight: 48,
              p: "4px",
              bgcolor: "surface.muted",
              borderRadius: "10px",
              "& .MuiTabs-indicator": { display: "none" },
              "& .MuiTab-root": { minHeight: 40, minWidth: 0, px: 1.5, py: 0.5, borderRadius: "7px", fontWeight: 700, fontSize: 14, textTransform: "none", color: "text.secondary" },
              "& .MuiTab-root.Mui-selected": { bgcolor: "background.paper", color: "text.primary" },
            }}
          >
            <Tab value="rent" label={t("retail.pos.tabRent")} />
            <Tab value="sell" label={t("retail.pos.tabSell")} />
          </Tabs>
            {elsewhere > 0 && (
              <Button
                variant="contained"
                color="secondary"
                disableElevation
                data-testid="other-side"
                startIcon={<Icon name={catalogTab === "rent" ? "basket" : "what"} size={18} />}
                onClick={() => setCatalogTab(catalogTab === "rent" ? "sell" : "rent")}
                sx={smallButton}
              >
                {t(catalogTab === "rent" ? "retail.pos.tabSell" : "retail.pos.tabRent")} · {elsewhere}
              </Button>
            )}
            {catalogTab === "sell" && (
              <Box sx={{ display: "flex", gap: "6px" }}>
                <Button variant="outlined" color="secondary" startIcon={<Icon name="basket" size={18} />} onClick={() => setSundryOpen(true)} sx={smallButton}>
                  {t("retail.pos.sundryBtn")}
                </Button>
                <Button variant="outlined" color="secondary" startIcon={<Icon name="plus" size={16} />} onClick={() => openUnlisted(inputValue.trim(), null)} sx={smallButton}>
                  {t("retail.pos.unlistedBtn")}
                </Button>
              </Box>
            )}
          </Box>

          {catalogTab === "rent" ? (
            renderRentalCatalog()
          ) : (
            <>
              <PosQuickPad priceLevel={priceLevel} warehouseId={warehouseId} onAdd={addMany} />
              {sellSection}
            </>
          )}
        </Box>
      </Box>

      <UnlistedItemDialog
        open={unlistedOpen}
        onClose={() => setUnlistedOpen(false)}
        initialName={unlistedPrefill}
        scannedBarcode={unlistedBarcode}
        warehouseId={warehouseId}
        onAdd={handleAddCustomLine}
      />

      <SundryDialog
        open={sundryOpen}
        onClose={() => setSundryOpen(false)}
        warehouseId={warehouseId}
        onAdd={handleAddCustomLine}
      />
    </Box>
  );
}
