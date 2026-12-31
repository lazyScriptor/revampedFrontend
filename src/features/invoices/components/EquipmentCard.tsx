import { memo } from "react";
import { Box, ButtonBase } from "@mui/material";
import { useTranslation } from "react-i18next";
import { MachinePicture } from "@/components/ui/pictures";
import { EquipmentNumberBadge } from "@/features/equipment/components/EquipmentNumberBadge";
import type { CatalogEquipment } from "../hooks/usePosEquipmentCatalog";
import { focusRing, money, NUM, RED } from "./newBill/shared";

interface EquipmentCardProps {
  item: CatalogEquipment;
  inCartQty: number;
  onAdd: (item: CatalogEquipment) => void;
}

/** One machine as a picture tile; a tap adds one. */
export const EquipmentCard = memo(function EquipmentCard({ item, inCartQty, onAdd }: EquipmentCardProps) {
  const { t } = useTranslation();
  const available = Number(item.available_qty) || 0;
  const out = available <= 0;
  const price = Number(item.base_rental_price) || 0;
  const minDays = Number(item.minimum_rental_days) || 1;
  const isDaily = minDays <= 1 && price === Number(item.extra_daily_rate);

  return (
    <Box
      role="group"
      data-add
      aria-label={item.equipment_name}
      aria-disabled={out || undefined}
      // the whole tile adds; an out-of-stock tap says why
      onClick={() => onAdd(item)}
      sx={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        minWidth: 0,
        textAlign: "center",
        borderRadius: "14px",
        border: "1px solid",
        borderColor: inCartQty > 0 ? "primary.main" : "divider",
        boxShadow: (theme) => (inCartQty > 0 ? `0 0 0 2px ${theme.palette.primary.main}` : "none"),
        bgcolor: "background.paper",
        overflow: "hidden",
        cursor: out ? "default" : "pointer",
        transition: "transform .12s",
        "&:active": { transform: out ? "none" : "scale(.96)" },
        "&:focus-within": { outline: "3px solid", outlineColor: "text.primary" },
        "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:active": { transform: "none" } },
      }}
    >
      <Box sx={{ width: "100%", height: 84, opacity: out ? 0.4 : 1, "& > span": { width: "100% !important", height: "100% !important", borderRadius: 0 }, "& img": { objectFit: "contain !important" } }}>
        <MachinePicture name={item.equipment_name} category={item.EquipmentCategory?.category_name} imageUrl={item.image_url} seed={item.equipment_id} size={84} />
      </Box>
      <Box
        title={out ? t("equipment.outOfStock") : t("invoices.newBill.inShop")}
        sx={{ position: "absolute", top: 8, left: 8, px: "8px", py: "1px", borderRadius: "9px", bgcolor: out ? "#B91C1C" : "rgba(15,23,42,.6)", color: "#fff", fontSize: 12, fontWeight: 700, ...NUM }}
      >
        {available}
      </Box>
      {inCartQty > 0 && (
        <Box
          aria-label={`${t("invoices.EquipmentCatalog.inOrder")}: ${inCartQty}`}
          role="img"
          sx={{ position: "absolute", top: 7, right: 7, minWidth: 32, height: 32, px: "8px", borderRadius: "16px", bgcolor: "primary.main", color: "primary.contrastText", fontSize: 17, fontWeight: 800, lineHeight: "32px", ...NUM }}
        >
          {inCartQty}
        </Box>
      )}
      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", width: "100%", minWidth: 0, px: "6px", pt: "6px", pb: "8px" }}>
        {item.serial_number && <EquipmentNumberBadge value={item.serial_number} size="sm" />}
        <Box sx={{ fontSize: 14, fontWeight: 700, lineHeight: 1.25, overflowWrap: "anywhere", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {item.equipment_name}
        </Box>
        {item.equipment_name_si && <Box sx={{ fontSize: 13, color: "text.secondary", lineHeight: 1.2 }}>{item.equipment_name_si}</Box>}
        <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: "5px", fontSize: 13, color: "text.secondary", fontWeight: 600, ...NUM }}>
          <Box component="span" sx={{ color: "text.primary", fontWeight: 800 }}>Rs. {money(price)}</Box>
          {isDaily ? (
            <span>{t("invoices.EquipmentCatalog.perDay")}</span>
          ) : (
            <span title={t("invoices.PosLedgerPanel.baseDCover", { minimum_rental_days: minDays })}>{t("invoices.EquipmentCatalog.daysShort", { count: minDays })}</span>
          )}
        </Box>
        {out && <Box sx={{ color: RED, fontSize: 13, fontWeight: 800 }}>{t("equipment.outOfStock")}</Box>}
      </Box>
      {!out && (
        <ButtonBase
          aria-label={t("invoices.EquipmentCatalog.add")}
          focusRipple
          onClick={(e) => {
            e.stopPropagation();
            onAdd(item);
          }}
          sx={{ position: "absolute", inset: 0, borderRadius: "14px", ...focusRing }}
        />
      )}
    </Box>
  );
});
