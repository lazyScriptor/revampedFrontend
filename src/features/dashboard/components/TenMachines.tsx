import { TONE } from "@/app/tones";
import { Box } from "@mui/material";
import { Tip } from "./Tip";

/** Ten little machines, the working ones filled in the shop's colour. */
export function TenMachines({ filled, size = 26, label }: { filled: number; size?: number; label: string }) {
  return (
    <Tip title={label}>
    <Box role="img" aria-label={label} tabIndex={0} sx={{ display: "flex", justifyContent: "space-between", gap: "2px", maxWidth: size * 12 }}>
      {Array.from({ length: 10 }, (_, i) => (
        <Box key={i} component="span" data-filled={i < filled} sx={{ display: "flex", flex: 1, maxWidth: size, color: i < filled ? "primary.main" : TONE.greySoft }}>
          <svg width="100%" viewBox="0 0 64 64" fill="currentColor">
            <path d="M4 18h56v32H4zM12 8h40v7H12zM9 52h12v8H9zm34 0h12v8H43z" />
            <path d="M36 23l-13 15h8l-3 9 13-16h-8z" fill="#fff" />
          </svg>
        </Box>
      ))}
    </Box>
    </Tip>
  );
}
