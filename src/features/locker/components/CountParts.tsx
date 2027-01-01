import type { ReactNode } from "react";
import { Box, Dialog, IconButton, InputBase, Typography } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import { useTranslation } from "react-i18next";

import { isZero, money } from "../lib/locker";
import { DrawerArt } from "./art";

/** Picture + word + amount: "stays", "goes home". */
export function PictureAmount({ picture, label, amount, tone, hint }: { picture: ReactNode; label: string; amount: number; tone?: string; hint?: ReactNode }) {
  return (
    <Box sx={{ flex: 1, minWidth: 0, bgcolor: "surface.muted", borderRadius: "12px", p: 1.25, display: "flex", alignItems: "center", gap: 1.25 }}>
      {picture}
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: "0.82rem", fontWeight: 700, color: "text.secondary", lineHeight: 1.25 }}>{label}</Typography>
        <Typography sx={{ fontWeight: 800, fontSize: "1.2rem", lineHeight: 1.2, color: tone, fontVariantNumeric: "tabular-nums" }}>Rs. {money(amount)}</Typography>
        {hint}
      </Box>
    </Box>
  );
}

/** The verdict on a count: green tick, or how much is missing or extra. */
export function CountResult({ difference }: { difference: number }) {
  const { t } = useTranslation();
  const ok = isZero(difference);
  return (
    <Box role="status" sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1, minHeight: 48, borderRadius: "12px", px: 1.5, fontWeight: 800, fontSize: "1.1rem", fontVariantNumeric: "tabular-nums", bgcolor: ok ? "success.light" : difference < 0 ? "error.light" : "warning.light", color: ok ? "success.dark" : difference < 0 ? "error.dark" : "warning.dark" }}>
      {ok && <CheckIcon />}
      <span>{ok ? t("locker.close.matches") : t(difference < 0 ? "locker.diff.short" : "locker.diff.over", { amount: money(Math.abs(difference)) })}</span>
    </Box>
  );
}

export function NoteField({ value, onChange, label, required }: { value: string; onChange: (v: string) => void; label: string; required?: boolean }) {
  return (
    <InputBase value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} required={required} slotProps={{ input: { "aria-label": label, maxLength: 1000 } }} sx={{ minHeight: 48, px: 1.5, border: "1px solid", borderColor: required && !value.trim() ? "error.main" : "border.strong", borderRadius: "10px", fontSize: "1rem" }} />
  );
}

/** Shared frame of the count windows: the drawer's picture, one title, no decoration. */
export function CountDialog({ open, onClose, title, expected, children }: { open: boolean; onClose?: () => void; title: string; expected?: ReactNode; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth slotProps={{ paper: { "aria-label": title, sx: { borderRadius: "16px", m: { xs: 1, sm: 4 }, width: { xs: "calc(100% - 16px)", sm: 400 }, maxHeight: { xs: "calc(100dvh - 16px)", sm: undefined } } } }}>
      <Box sx={{ p: { xs: 1.75, sm: 2.25 }, display: "flex", flexDirection: "column", gap: 1.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <DrawerArt size={46} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography component="h2" sx={{ fontWeight: 800, fontSize: "1.15rem", lineHeight: 1.25 }}>{title}</Typography>
            {expected}
          </Box>
          {onClose && (
            <IconButton onClick={onClose} aria-label={t("common.close")} sx={{ width: 44, height: 44, bgcolor: "surface.muted", borderRadius: "10px" }}>
              <CloseIcon />
            </IconButton>
          )}
        </Box>
        {children}
      </Box>
    </Dialog>
  );
}
