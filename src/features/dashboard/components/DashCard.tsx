import { useId, useState, type ReactNode } from "react";
import { Box, Button, Dialog, DialogContent, IconButton, Skeleton, Tooltip, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import OpenInFullOutlinedIcon from "@mui/icons-material/OpenInFullOutlined";
import { useTranslation } from "react-i18next";
import { TimeMarker, type Covers } from "./TimeMarker";

export interface DashCardProps {
  icon: ReactNode;
  title: string;
  covers: Covers;
  /** The figure ignores the depot filter. */
  wholeShop?: boolean;
  /** A one line explanation on the title, for hover and focus. */
  hint?: string;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  /** Reloading: the old picture stays, a little faded. */
  busy?: boolean;
  empty?: { icon: ReactNode; words: string } | null;
  skeleton?: "number" | "chart" | "list";
  /** What the big window shows. The card's own body when left out. */
  big?: ReactNode;
  children?: ReactNode;
}

const SHAPES = { number: ["40%", "70%"], chart: ["40%", "90%", "30%"], list: ["100%", "100%", "100%", "100%"] };

/** The one shell of every dashboard card: picture + title + time, the body, and "open big". */
export function DashCard({ icon, title, covers, wholeShop, hint, loading, error, onRetry, busy, empty, skeleton = "number", big, children }: DashCardProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const titleId = useId();

  const content = (inBig: boolean) => {
    if (loading) {
      const shapes = SHAPES[skeleton];
      return (
        <Box role="status" aria-busy="true" aria-label={t("common.loading")} sx={{ display: "flex", flexDirection: "column", gap: "8px", height: "100%", p: "4px 0" }}>
          {shapes.map((width, i) => (
            <Skeleton key={i} variant="rounded" width={width} height={skeleton === "list" ? 56 : skeleton === "chart" && i === 1 ? "55%" : 26} />
          ))}
        </Box>
      );
    }
    if (error) {
      return (
        <Box sx={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "8px", textAlign: "center" }}>
          <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{t("dashboard.simple.loadError")}</Typography>
          <Button variant="outlined" color="secondary" onClick={onRetry} sx={{ minHeight: 44, borderRadius: "10px", textTransform: "none" }}>
            {t("common.retry", "Retry")}
          </Button>
        </Box>
      );
    }
    if (empty) {
      return (
        <Box sx={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "6px", textAlign: "center", color: "text.secondary" }}>
          {empty.icon}
          <Typography sx={{ fontWeight: 700, fontSize: 14, color: "text.primary" }}>{empty.words}</Typography>
        </Box>
      );
    }
    return inBig && big !== undefined ? big : children;
  };

  const head = (inBig: boolean) => (
    <Box sx={{ containerType: "inline-size", flexShrink: 0, borderBottom: inBig ? 1 : 0, borderColor: "divider" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: "8px", minHeight: 44, pl: inBig ? "16px" : "12px", pr: "4px", "@container (max-width: 260px)": { pl: "10px", pr: 0, gap: "6px" } }}>
        <Box component="span" aria-hidden="true" sx={{ display: "flex", color: "text.primary", "& svg": { fontSize: 22 }, "@container (max-width: 260px)": { "& svg": { fontSize: 18 } } }}>{icon}</Box>
        {/* A narrow card puts the time under the title, so neither is cut. */}
        <Box sx={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: "8px", "@container (max-width: 260px)": { flexDirection: "column", alignItems: "flex-start", gap: 0 } }}>
          <Tooltip title={hint ?? title}>
            <Typography id={inBig ? titleId : undefined} component="h2" sx={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden", fontSize: inBig ? 18 : 15, fontWeight: 800, minWidth: 0, maxWidth: "100%", lineHeight: 1.35, "@container (max-width: 260px)": { fontSize: 14 } }}>
              {title}
            </Typography>
          </Tooltip>
          <Box sx={{ ml: "auto", minWidth: 0, maxWidth: "100%", overflow: "hidden", "@container (max-width: 260px)": { ml: 0 } }}>
            <TimeMarker covers={covers} wholeShop={wholeShop} />
          </Box>
        </Box>
        <IconButton
          onClick={() => setOpen(!inBig)}
          aria-label={inBig ? t("common.close", "Close") : t("dashboard.openInvoices.expand", "Expand")}
          sx={{ width: 44, height: 44, flexShrink: 0, "@container (max-width: 260px)": { width: 36 } }}
        >
          {inBig ? <CloseIcon fontSize="small" /> : <OpenInFullOutlinedIcon sx={{ fontSize: 17 }} />}
        </IconButton>
      </Box>
    </Box>
  );

  const faded = { opacity: busy && !loading ? 0.55 : 1, transition: "opacity .2s", "@media (prefers-reduced-motion: reduce)": { transition: "none" } };

  return (
    <Box sx={{ height: "100%", width: "100%", display: "flex", flexDirection: "column", minHeight: 0 }}>
      {head(false)}
      <Box sx={{ flex: 1, minHeight: 0, overflow: "auto", containerType: "size", px: "12px", pb: "10px", ...faded }}>{content(false)}</Box>
      <Dialog fullScreen open={open} onClose={() => setOpen(false)} aria-labelledby={titleId}>
        {head(true)}
        <DialogContent sx={{ p: "16px", minHeight: 0, containerType: "inline-size", ...faded }}>{open && content(true)}</DialogContent>
      </Dialog>
    </Box>
  );
}
