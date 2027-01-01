import { useEffect, useRef } from "react";
import { Box, ButtonBase, InputBase } from "@mui/material";
import BackspaceOutlinedIcon from "@mui/icons-material/BackspaceOutlined";
import { useTranslation } from "react-i18next";

import { money } from "../lib/locker";

// Coloured like the real notes, so they are found without reading.
const NOTES = [
  { value: 100, colour: "#B4530A" },
  { value: 500, colour: "#6D4AA3" },
  { value: 1000, colour: "#2F7D4F" },
  { value: 5000, colour: "#8F6E14" },
];
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "<"];
const MAX = 99_999_999;

/** Keeps digits and one decimal point with two places. */
export const cleanAmount = (raw: string): string => {
  const [whole, ...rest] = raw.replace(/[^\d.]/g, "").split(".");
  const digits = whole.replace(/^0+(?=\d)/, "");
  const text = rest.length ? `${digits || "0"}.${rest.join("").slice(0, 2)}` : digits;
  return Number(text) > MAX ? String(MAX) : text;
};

/**
 * The locker's one way to enter money: tap notes (they add up), tap digits, or type.
 * On touch screens the phone keyboard stays closed; the pad is the keyboard.
 */
export function MoneyPad({ value, onChange, label, colour = "text.primary", autoFocus = false, compact = false }: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  colour?: string;
  autoFocus?: boolean;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) input.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  const press = (k: string) => onChange(cleanAmount(k === "<" ? value.slice(0, -1) : value + k));
  const [whole, decimals] = value.split(".");
  const shown = value === "" ? "" : `${whole === "" ? "0" : Number(whole).toLocaleString("en-LK")}${decimals === undefined ? "" : `.${decimals}`}`;
  const keyHeight = compact ? 46 : 52;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <InputBase
        inputRef={input}
        value={shown}
        placeholder="0"
        onChange={(e) => onChange(cleanAmount(e.target.value))}
        slotProps={{ input: { "aria-label": label, inputMode: "none", autoComplete: "off", maxLength: 14 } }}
        sx={{
          "& input": {
            p: 0, textAlign: "right", fontWeight: 800, fontSize: "2.35rem", lineHeight: 1.15, height: 46, letterSpacing: "-0.02em",
            fontVariantNumeric: "tabular-nums", color: colour, caretColor: "transparent",
            "&::placeholder": { color: "text.disabled", opacity: 0.6 },
          },
        }}
      />
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 1 }}>
        {NOTES.map((n) => (
          <ButtonBase
            key={n.value}
            onClick={() => onChange(cleanAmount(String((Number(value) || 0) + n.value)))}
            aria-label={`+${n.value}`}
            sx={{ height: 46, borderRadius: "5px", bgcolor: n.colour, color: "#fff", fontWeight: 800, fontSize: "0.95rem", fontVariantNumeric: "tabular-nums", boxShadow: "inset 0 0 0 3px rgba(255,255,255,.28)", "&:active": { transform: "scale(.95)" } }}
          >
            {money(n.value)}
          </ButtonBase>
        ))}
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1 }}>
        {KEYS.map((k) => (
          <ButtonBase
            key={k}
            onClick={() => press(k)}
            aria-label={k === "<" ? t("locker.pad.erase") : k}
            sx={{ height: keyHeight, borderRadius: "10px", bgcolor: "surface.muted", fontSize: "1.4rem", fontWeight: 700, fontVariantNumeric: "tabular-nums", "&:hover": { bgcolor: "surface.sunken" }, "&:active": { transform: "scale(.95)" } }}
          >
            {k === "<" ? <BackspaceOutlinedIcon /> : k}
          </ButtonBase>
        ))}
      </Box>
    </Box>
  );
}
