import React from "react";
import { Box, ButtonBase, Switch, FormControlLabel, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import type { OpenInvoiceAgeDays } from "@/features/dashboard/types";

interface AgeFilterChipsProps {
  value: OpenInvoiceAgeDays;
  onChange: (days: OpenInvoiceAgeDays) => void;
  showOnlyOverdueToggle?: boolean;
  onlyOverdue?: boolean;
  onOnlyOverdueChange?: (next: boolean) => void;
}

const AGE_OPTIONS: { days: OpenInvoiceAgeDays; key: string; fallback: string }[] = [
  { days: 7, key: "dashboard.openInvoices.age7", fallback: "> 1 week" },
  { days: 14, key: "dashboard.openInvoices.age14", fallback: "> 2 weeks" },
  { days: 30, key: "dashboard.openInvoices.age30", fallback: "> 1 month" },
  { days: 90, key: "dashboard.openInvoices.age90", fallback: "> 3 months" },
  { days: 0, key: "dashboard.openInvoices.ageAll", fallback: "All time" },
];

export const AgeFilterChips: React.FC<AgeFilterChipsProps> = ({
  value,
  onChange,
  showOnlyOverdueToggle = false,
  onlyOverdue = false,
  onOnlyOverdueChange,
}) => {
  const { t } = useTranslation();

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0, overflowX: "auto", scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" }, p: "3px" }}>
      {AGE_OPTIONS.map((opt) => {
        const active = value === opt.days;
        return (
          <ButtonBase
            key={opt.days}
            onClick={() => onChange(opt.days)}
            aria-pressed={active}
            sx={{
              flexShrink: 0,
              minHeight: 44,
              px: "10px",
              borderRadius: "10px",
              fontSize: 13,
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
              bgcolor: active ? "secondary.main" : "surface.muted",
              color: active ? "secondary.contrastText" : "text.secondary",
              "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" },
            }}
          >
            {t(opt.key, opt.fallback)}
          </ButtonBase>
        );
      })}

      {showOnlyOverdueToggle && onOnlyOverdueChange && (
        <FormControlLabel
          sx={{ m: 0, ml: "auto", flexShrink: 0, minHeight: 44 }}
          control={
            <Switch
              color="error"
              checked={onlyOverdue}
              onChange={(e) => onOnlyOverdueChange(e.target.checked)}
              slotProps={{ input: { "aria-label": t("dashboard.openInvoices.onlyOverdue", "Only overdue") } }}
            />
          }
          label={
            <Typography sx={{ fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", color: onlyOverdue ? "var(--gg-bad, #B91C1C)" : "text.secondary" }}>
              {t("dashboard.openInvoices.onlyOverdue", "Only overdue")}
            </Typography>
          }
        />
      )}
    </Box>
  );
};
