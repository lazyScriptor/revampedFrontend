import type { ReactNode } from "react";
import { Box, ButtonBase, type ButtonBaseProps } from "@mui/material";

export type BigActionTone = "primary" | "soft" | "in" | "out";

const TONES: Record<BigActionTone, { bgcolor: string; color: string }> = {
  primary: { bgcolor: "primary.main", color: "primary.contrastText" },
  soft: { bgcolor: "surface.muted", color: "text.primary" },
  in: { bgcolor: "#047857", color: "#fff" },
  out: { bgcolor: "#B91C1C", color: "#fff" },
};

export interface BigActionProps extends Omit<ButtonBaseProps, "children"> {
  /** One picture, or two to show "this goes there". */
  icons?: ReactNode[];
  label: ReactNode;
  /** A small number on the right (print count). */
  count?: number;
  tone?: BigActionTone;
}

/** The big main button: picture (→ picture) + word. */
export function BigAction({ icons = [], label, count, tone = "primary", sx, ...props }: BigActionProps) {
  return (
    <ButtonBase
      focusRipple
      {...props}
      sx={{
        height: 62,
        flex: 1,
        minWidth: 0,
        px: "14px",
        gap: "12px",
        borderRadius: "12px",
        fontSize: 20,
        fontWeight: 800,
        whiteSpace: "nowrap",
        ...TONES[tone],
        "& svg": { flexShrink: 0 },
        "&:active": { transform: "scale(.98)" },
        "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: "2px" },
        "&.Mui-disabled": { bgcolor: "surface.muted", color: "text.secondary" },
        "@media (prefers-reduced-motion: reduce)": { "&:active": { transform: "none" } },
        ...(sx as object),
      }}
    >
      {icons.map((icon, i) => (
        <Box key={i} component="span" aria-hidden="true" sx={{ display: "contents" }}>
          {i > 0 && <span>→</span>}
          {icon}
        </Box>
      ))}
      <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis" }}>{label}</Box>
      {count !== undefined && count > 0 && (
        <Box
          component="span"
          data-testid="big-action-count"
          sx={{ minWidth: 24, height: 24, px: "6px", borderRadius: "12px", bgcolor: "secondary.main", color: "secondary.contrastText", fontSize: 13, fontWeight: 700, lineHeight: "24px", fontVariantNumeric: "tabular-nums" }}
        >
          {count}
        </Box>
      )}
    </ButtonBase>
  );
}
