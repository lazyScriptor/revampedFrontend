// The app theme is light: its dark input text has to be overridden on the dark console.
export const consoleInput = {
  "& .MuiOutlinedInput-root": { color: "#f1f5f9", bgcolor: "transparent", fontSize: "0.88rem", "& fieldset": { borderColor: "#334155" }, "&:hover fieldset": { borderColor: "#475569" }, "&.Mui-focused fieldset": { borderColor: "#f59e0b" } },
  "& .MuiOutlinedInput-input, & textarea": { color: "#f1f5f9", WebkitTextFillColor: "#f1f5f9" },
  "& input::placeholder, & textarea::placeholder": { color: "#64748b", WebkitTextFillColor: "#64748b", opacity: 1 },
} as const;

export const consoleCard = { border: "1px solid #1e293b", borderRadius: 2, bgcolor: "#0f172a", p: 2 } as const;
export const consoleNum = { fontVariantNumeric: "tabular-nums" } as const;
export const quietButton = { color: "#94a3b8", textTransform: "none", fontWeight: 700, "&.Mui-disabled": { color: "#475569" } } as const;
export const mainButton = { textTransform: "none", fontWeight: 800, bgcolor: "#f59e0b", color: "#0f172a", "&:hover": { bgcolor: "#fbbf24" }, "&.Mui-disabled": { bgcolor: "#1e293b", color: "#475569" } } as const;
export const consoleDialog = { bgcolor: "#0f172a", color: "#f1f5f9", backgroundImage: "none", border: "1px solid #334155" } as const;
