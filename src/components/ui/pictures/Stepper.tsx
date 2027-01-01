import { useState } from "react";
import { Box, ButtonBase } from "@mui/material";
import { useTranslation } from "react-i18next";
import { CountBox } from "@/components/ui/CountBox";

export interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  /** Read by screen readers, e.g. "Quantity". */
  label: string;
  min?: number;
  max?: number;
  /** The smallest number that can be typed, when − may go lower (0 takes a line off the bill). */
  typedMin?: number;
  /** Small word under the number ("days"). */
  unit?: string;
  disabled?: boolean;
}

/** − number +, where the number can also be typed. */
export function Stepper({ value, onChange, label, min = 0, max = Number.MAX_SAFE_INTEGER, typedMin = min, unit, disabled }: StepperProps) {
  const { t } = useTranslation();
  const [over, setOver] = useState(false);
  const button = (sign: "−" | "+", next: number, blocked: boolean) => (
    <ButtonBase
      type="button"
      focusRipple
      aria-label={`${label} ${sign}`}
      disabled={disabled || blocked}
      onClick={() => onChange(next)}
      sx={{ width: 44, height: 46, flexShrink: 0, fontSize: 23, fontWeight: 700, borderRadius: "10px", "&.Mui-disabled": { opacity: 0.35 }, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" } }}
    >
      {sign}
    </ButtonBase>
  );
  const under = over ? t("common.mostIs", { most: max }) : unit;
  return (
    <Box role="group" aria-label={label} sx={{ display: "flex", alignItems: "center", bgcolor: "surface.muted", borderRadius: "10px", height: 46 }}>
      {button("−", value - 1, value <= min)}
      <Box component="label" sx={{ display: "flex", flexDirection: "column", justifyContent: "center", height: 40, minWidth: unit ? 56 : 38, px: "2px", borderRadius: "8px", bgcolor: "background.paper", border: "1px solid", borderColor: over ? "error.main" : "divider", cursor: "text", "&:focus-within": { borderColor: "text.primary", boxShadow: (theme) => `0 0 0 1px ${theme.palette.text.primary}` } }}>
        <CountBox value={value} onChange={onChange} label={label} min={typedMin} max={max} disabled={disabled} onOver={setOver} sx={{ width: unit ? 52 : 34, mx: "auto", "& input": { height: 20, lineHeight: "20px" } }} />
        {under && <Box component="small" role={over ? "alert" : undefined} sx={{ display: "block", textAlign: "center", whiteSpace: "nowrap", fontSize: 12, lineHeight: 1.1, fontWeight: over ? 800 : 600, color: over ? "error.main" : "text.secondary" }}>{under}</Box>}
      </Box>
      {button("+", value + 1, value >= max)}
    </Box>
  );
}
