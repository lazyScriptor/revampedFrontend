import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "./Icon";

export interface ColumnHeaderProps {
  icon: IconName;
  title: string;
  /** "now" paints it in the shop colour (you are here); "done" adds the tick. */
  state?: "now" | "done" | "idle";
  right?: ReactNode;
}

/** The question at the top of a column: picture, title, state, right slot. */
export function ColumnHeader({ icon, title, state = "idle", right }: ColumnHeaderProps) {
  const { t } = useTranslation();
  return (
    <Box
      data-state={state}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        height: 56,
        flexShrink: 0,
        px: "14px",
        borderBottom: "1px solid",
        borderColor: state === "now" ? "primary.main" : "divider",
        bgcolor: state === "now" ? "primary.main" : "transparent",
        color: state === "now" ? "primary.contrastText" : "text.primary",
      }}
    >
      <Icon name={icon} size={26} />
      <Typography component="h2" noWrap sx={{ fontSize: 18, fontWeight: 800 }}>{title}</Typography>
      {state === "done" && (
        <Box component="span" role="img" aria-label={t("pictures.done")} sx={{ width: 24, height: 24, borderRadius: "50%", bgcolor: "#047857", color: "#fff", display: "grid", placeItems: "center", flexShrink: 0 }}>
          <Icon name="ok" size={16} />
        </Box>
      )}
      {right && <Box sx={{ ml: "auto", display: "flex", gap: "6px", alignItems: "center" }}>{right}</Box>}
    </Box>
  );
}
