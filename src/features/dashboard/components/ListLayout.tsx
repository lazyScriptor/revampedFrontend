import { Gee, type Pose } from "@/features/gee/Gee";
import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";

/** Controls on top, the scrolling list in the middle, the footer below. In the big window all of it flows. */
export function ListLayout({ top, footer, big, children }: { top?: ReactNode; footer?: ReactNode; big: boolean; children: ReactNode }) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "6px", height: big ? "auto" : "100%", minHeight: 0, maxWidth: big ? 960 : "none", mx: "auto" }}>
      {top}
      <Box sx={big ? {} : { flex: 1, minHeight: 120, overflowY: "auto" }}>{children}</Box>
      {footer}
    </Box>
  );
}

/** A tick is passed only when there is truly nothing, not when a filter hides it. */
export function Nothing({ icon, gee, words }: { icon?: ReactNode; gee?: Pose; words: string }) {
  return (
    <Box sx={{ height: "100%", minHeight: 96, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "6px", textAlign: "center", color: "var(--gg-good, #047857)" }}>
      {gee ? <Gee pose={gee} size={64} off={icon} /> : icon}
      <Typography sx={{ fontWeight: 800, fontSize: 14, color: "text.primary" }}>{words}</Typography>
    </Box>
  );
}
