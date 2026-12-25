import type { ReactNode } from "react";
import { Box, Button, DialogTitle, IconButton, type ButtonProps } from "@mui/material";
import { Icon } from "./Icon";

/** The shared look of the small windows: round corners, no shadow. */
export const dialogPaper = { sx: { borderRadius: "18px", boxShadow: "none" } } as const;

/** Picture, title, close. */
export function DialogHead({ id, picture, title, onClose, closeLabel, disabled }: { id?: string; picture?: ReactNode; title: ReactNode; onClose?: () => void; closeLabel?: string; disabled?: boolean }) {
  return (
    <DialogTitle id={id} component="h2" sx={{ display: "flex", alignItems: "center", gap: "12px", p: "14px 16px", fontSize: 19, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
      {picture}
      <Box component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: "break-word" }}>{title}</Box>
      {onClose && (
        <IconButton aria-label={closeLabel} onClick={onClose} disabled={disabled} sx={{ width: 44, height: 44, flexShrink: 0 }}>
          <Icon name="x" size={20} />
        </IconButton>
      )}
    </DialogTitle>
  );
}

/** The plain "No" beside the big button. */
export function NoButton({ children, ...props }: ButtonProps) {
  return (
    <Button color="inherit" {...props} sx={{ minHeight: 62, minWidth: 72, flexShrink: 0, borderRadius: "12px", fontWeight: 800, fontSize: 16, textTransform: "none" }}>
      {children}
    </Button>
  );
}

export const dialogFoot = { px: "16px", pb: "16px", pt: "4px", gap: 1, "& > :not(style) ~ :not(style)": { ml: 0 } } as const;
