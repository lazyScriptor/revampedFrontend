import { useState } from "react";
import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { resolveAssetUrl } from "@/lib/assetUrl";
import { faceColour } from "@/components/ui/pictures";
import type { StockStatus } from "../api/stock.types";
import { STOCK_STATUS_LABEL } from "../components/StockDot";
import { CatIcon } from "../components/CategoryIcon";

/** The shop's photo, else the category's picture on its own colour. */
export function ProductPicture({ imageUrl, icon, seed, size }: { imageUrl?: string | null; icon?: string | null; seed: number | string; size: number | "fill" }) {
  const src = resolveAssetUrl(imageUrl);
  const [failed, setFailed] = useState<string | null>(null);
  const photo = src && failed !== src ? src : null;
  const box = size === "fill" ? { width: "100%", height: "100%" } : { width: size, height: size, borderRadius: "11px" };
  return (
    <Box component="span" aria-hidden="true" sx={{ ...box, display: "grid", placeItems: "center", flexShrink: 0, overflow: "hidden", bgcolor: photo ? "surface.muted" : faceColour(seed), color: "#fff" }}>
      {photo ? (
        <img src={photo} alt="" onError={() => setFailed(photo)} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
      ) : (
        <CatIcon name={icon} sx={{ fontSize: size === "fill" ? 40 : size * 0.6 }} />
      )}
    </Box>
  );
}

const STOCK_COLOUR: Record<StockStatus, string> = { in_stock: "#047857", low: "#B45309", out: "#B91C1C", not_counted: "#475569", untracked: "#475569" };

/** The stock, said with a number or a word: the number when there is enough, "Low 3", "Out", "Not counted". */
export function StockBadge({ status, qty, unit }: { status: StockStatus; qty: number; unit: string }) {
  const { t } = useTranslation();
  const word = t(STOCK_STATUS_LABEL[status]);
  const text = status === "in_stock" ? qty.toLocaleString() : status === "low" ? `${word} ${qty.toLocaleString()}` : word;
  const label = `${word}: ${qty.toLocaleString()} ${unit}`;
  return (
    <Box
      component="span"
      data-testid={`stock-dot-${status}`}
      role="img"
      aria-label={label}
      title={label}
      sx={{ display: "inline-block", px: "7px", py: "1px", borderRadius: "9px", bgcolor: STOCK_COLOUR[status], color: "#fff", fontSize: 12, fontWeight: 700, lineHeight: 1.5, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}
    >
      {text}
    </Box>
  );
}

export const tileSx = (chosen: boolean) =>
  ({
    position: "relative",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    minWidth: 0,
    textAlign: "center",
    borderRadius: "14px",
    border: "1px solid",
    borderColor: chosen ? "primary.main" : "divider",
    boxShadow: (theme: any) => (chosen ? `0 0 0 2px ${theme.palette.primary.main}` : "none"),
    bgcolor: "background.paper",
    overflow: "hidden",
    cursor: "pointer",
    userSelect: "none",
    "&:active": { transform: "scale(.96)" },
    "&:focus-visible": { outline: "3px solid", outlineColor: "text.primary" },
    "@media (prefers-reduced-motion: reduce)": { "&:active": { transform: "none" } },
  }) as const;

export const inCartSx = { minWidth: 32, height: 32, px: "8px", borderRadius: "16px", bgcolor: "primary.main", color: "primary.contrastText", fontSize: 17, fontWeight: 800, lineHeight: "32px", textAlign: "center", fontVariantNumeric: "tabular-nums" } as const;
