import React from "react";
import { Box } from "@mui/material";

/** Little blocks showing how many of the four columns a card takes. */
export const WidthBlocks: React.FC<{ w: number }> = ({ w }) => (
  <Box component="span" aria-hidden="true" sx={{ display: "inline-flex", gap: "2px" }}>
    {[1, 2, 3, 4].map((n) => (
      <Box key={n} component="span" sx={{ width: 5, height: 12, borderRadius: "1px", bgcolor: "currentColor", opacity: n <= w ? 1 : 0.25 }} />
    ))}
  </Box>
);
