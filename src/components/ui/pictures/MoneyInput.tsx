import { useState } from "react";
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

/** Digits with at most one point and two decimals. */
const clean = (raw: string) => {
  const [whole = "", ...rest] = raw.replace(/[^\d.]/g, "").split(".");
  return whole.slice(0, 9) + (rest.length ? `.${rest.join("").slice(0, 2)}` : "");
};

/** Money field: "Rs. [ 1500 ] ✕". */
export function MoneyInput({ value, onChange, label, all, disabled }: MoneyInputProps) {
  const { t } = useTranslation();
  // What is being typed ("12." must not lose its point).
  const [draft, setDraft] = useState<string | null>(null);
  const typed = draft !== null && (Number(draft) || 0) === value;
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
        value={typed ? draft : value ? String(value) : ""}
        placeholder="0"
        disabled={disabled}
        onChange={(e) => {
          const next = clean(e.target.value);
          setDraft(next);
          onChange(Number(next) || 0);
        }}
        onBlur={() => setDraft(null)}
        slotProps={{ input: { "aria-label": label, inputMode: "decimal", autoComplete: "off" } }}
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
