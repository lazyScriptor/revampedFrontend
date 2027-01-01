import { Box, ButtonBase } from "@mui/material";
import { NOTES, noteColumns } from "./notes";

/** Tapping a note adds its value. */
export function NoteButtons({ onAdd, disabled }: { onAdd: (value: number) => void; disabled?: boolean }) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(12, minmax(0, 1fr))", gap: "7px" }}>
      {NOTES.map((n) => (
        <ButtonBase
          key={n.value}
          disabled={disabled}
          focusRipple
          onClick={() => onAdd(n.value)}
          aria-label={`+${n.value}`}
          sx={{
            gridColumn: noteColumns(n.value),
            height: 44,
            borderRadius: "5px",
            bgcolor: n.colour,
            color: "#fff",
            fontWeight: 800,
            fontSize: 14,
            fontVariantNumeric: "tabular-nums",
            boxShadow: "inset 0 0 0 3px rgba(255,255,255,.28)",
            "&:active": { transform: "scale(.95)" },
            "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: "2px" },
            "&.Mui-disabled": { opacity: 0.45 },
            "@media (prefers-reduced-motion: reduce)": { "&:active": { transform: "none" } },
          }}
        >
          {n.value.toLocaleString("en-LK")}
        </ButtonBase>
      ))}
    </Box>
  );
}
