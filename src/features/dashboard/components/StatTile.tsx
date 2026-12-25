import type { ReactNode } from "react";
import { Box, ButtonBase } from "@mui/material";
import { C, nums } from "./look";

export interface StatTileProps {
  icon: ReactNode;
  value: ReactNode;
  label: string;
  colour?: string;
  /** Makes the tile a filter button. */
  onPress?: () => void;
  pressed?: boolean;
}

/** Picture, number, one word. */
export function StatTile({ icon, value, label, colour, onPress, pressed }: StatTileProps) {
  const inner = (
    <>
      <Box component="span" aria-hidden="true" sx={{ display: "flex", color: colour ?? "text.secondary", "& svg": { fontSize: 18 } }}>{icon}</Box>
      <Box component="span" sx={{ fontSize: 17, fontWeight: 800, lineHeight: 1.15, color: colour ?? "text.primary", whiteSpace: "nowrap", ...nums }}>{value}</Box>
      <Box component="span" sx={{ fontSize: 12, fontWeight: 600, color: "text.secondary", maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</Box>
    </>
  );
  const sx = { flex: 1, minWidth: 0, minHeight: 56, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", bgcolor: C.soft, borderRadius: "10px", p: "4px", border: "2px solid", borderColor: pressed ? "text.primary" : "transparent" } as const;
  return onPress ? (
    <ButtonBase onClick={onPress} aria-pressed={pressed} sx={{ ...sx, "&.Mui-focusVisible": { borderColor: "text.primary" } }}>
      {inner}
    </ButtonBase>
  ) : (
    <Box sx={sx}>{inner}</Box>
  );
}
