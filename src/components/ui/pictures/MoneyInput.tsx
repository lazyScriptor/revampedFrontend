import { Box, ButtonBase, InputBase } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon } from "./Icon";

export interface MoneyInputProps {
  value: number;
  onChange: (value: number) => void;
  label: string;
  /** When given, an empty field offers "all" (this amount). A filled field offers to clear. */
  all?: number;
  disabled?: boolean;
}

/** Whole-rupee money field: "Rs. [ 1500 ] ✕". */
export function MoneyInput({ value, onChange, label, all, disabled }: MoneyInputProps) {
  const { t } = useTranslation();
  const showAll = !value && all !== undefined && all > 0;
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        height: 56,
        pl: "12px",
        pr: "6px",
        border: "2px solid",
        borderColor: "divider",
        borderRadius: "12px",
        bgcolor: "background.paper",
        color: "text.secondary",
        fontWeight: 700,
        "&:focus-within": { borderColor: "text.primary" },
      }}
    >
      <span aria-hidden="true">Rs.</span>
      <InputBase
        value={value ? String(value) : ""}
        placeholder="0"
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, "").slice(0, 9)) || 0)}
        slotProps={{ input: { "aria-label": label, inputMode: "numeric", autoComplete: "off" } }}
        sx={{ flex: 1, minWidth: 0, "& input": { p: 0, textAlign: "right", fontSize: 27, fontWeight: 800, color: "text.primary", fontVariantNumeric: "tabular-nums" } }}
      />
      {(showAll || Boolean(value)) && (
        <ButtonBase
          disabled={disabled}
          focusRipple
          onClick={() => onChange(showAll ? (all as number) : 0)}
          aria-label={showAll ? undefined : t("pictures.clear")}
          sx={{
            minWidth: 44,
            height: 44,
            px: "11px",
            borderRadius: "8px",
            bgcolor: "surface.muted",
            color: "text.primary",
            fontWeight: 700,
            "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" },
          }}
        >
          {showAll ? t("pictures.all") : <Icon name="x" size={18} />}
        </ButtonBase>
      )}
    </Box>
  );
}
