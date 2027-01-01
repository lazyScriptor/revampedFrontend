import { useState } from "react";
import { InputBase, type SxProps, type Theme } from "@mui/material";

interface CountBoxProps {
  value: number;
  onChange: (value: number) => void;
  label: string;
  /** The smallest number that can be typed. Less is not taken, and the old number comes back. */
  min?: number;
  max?: number;
  disabled?: boolean;
  /** Told when more than `max` was typed (and `max` was taken instead), and when that is over. */
  onOver?: (over: boolean) => void;
  sx?: SxProps<Theme>;
}

/** The number between − and +: tap it and type. While it is empty nothing changes. */
export function CountBox({ value, onChange, label, min = 0, max = Number.MAX_SAFE_INTEGER, disabled, onOver, sx }: CountBoxProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const type = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 6);
    const over = digits !== "" && Number(digits) > max;
    const next = over ? max : Number(digits);
    onOver?.(over);
    setTyped(digits === "" ? "" : String(next));
    if (digits !== "" && next >= min && next !== value) onChange(next);
  };
  return (
    <InputBase
      value={typed ?? String(value)}
      disabled={disabled}
      onChange={(e) => type(e.target.value)}
      onFocus={(e) => (e.target as HTMLInputElement).select()}
      onBlur={() => {
        setTyped(null);
        onOver?.(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Enter") return;
        e.preventDefault(); // it ends the typing, it does not send the form
        (e.target as HTMLInputElement).blur();
      }}
      slotProps={{ input: { "aria-label": label, inputMode: "numeric", autoComplete: "off" } }}
      sx={[{ "& input": { p: 0, textAlign: "center", fontWeight: 800, fontSize: 17, fontVariantNumeric: "tabular-nums" } }, ...(Array.isArray(sx) ? sx : [sx])]}
    />
  );
}
