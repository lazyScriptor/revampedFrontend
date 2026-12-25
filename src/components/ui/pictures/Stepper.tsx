import { Box, ButtonBase } from "@mui/material";

export interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  /** Read by screen readers, e.g. "Quantity". */
  label: string;
  min?: number;
  max?: number;
  /** Small word under the number ("days"). */
  unit?: string;
  disabled?: boolean;
}

/** − number + */
export function Stepper({ value, onChange, label, min = 0, max = Number.MAX_SAFE_INTEGER, unit, disabled }: StepperProps) {
  const button = (sign: "−" | "+", next: number, blocked: boolean) => (
    <ButtonBase
      focusRipple
      aria-label={`${label} ${sign}`}
      disabled={disabled || blocked}
      onClick={() => onChange(next)}
      sx={{ width: 44, height: 46, fontSize: 23, fontWeight: 700, borderRadius: "10px", "&.Mui-disabled": { opacity: 0.35 }, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" } }}
    >
      {sign}
    </ButtonBase>
  );
  return (
    <Box role="group" aria-label={label} sx={{ display: "flex", alignItems: "center", bgcolor: "surface.muted", borderRadius: "10px", height: 46 }}>
      {button("−", value - 1, value <= min)}
      <Box component="span" sx={{ minWidth: unit ? 60 : 30, textAlign: "center", fontWeight: 800, fontSize: 17, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>
        {value}
        {unit && <Box component="small" sx={{ display: "block", fontSize: 12, fontWeight: 600, color: "text.secondary" }}>{unit}</Box>}
      </Box>
      {button("+", value + 1, value >= max)}
    </Box>
  );
}
