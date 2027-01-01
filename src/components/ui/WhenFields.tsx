import { Box, TextField } from "@mui/material";
import { useTranslation } from "react-i18next";
import { clockOf, isFutureWhen, todayLocalStr } from "@/lib/dates";

interface Props {
  /** The day, "YYYY-MM-DD". */
  date: string;
  /** "HH:MM", or "" while it is simply now. */
  time: string;
  onChange: (date: string, time: string) => void;
  dateLabel: string;
  dateTestId?: string;
  size?: "small" | "medium";
}

/** A day and its time, side by side. Untouched, it means now; neither can be later than now. */
export function WhenFields({ date, time, onChange, dateLabel, dateTestId, size = "small" }: Props) {
  const { t } = useTranslation();
  const future = isFutureWhen(date, time);
  const shown = time || clockOf(new Date());
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 3fr) minmax(0, 2fr)", gap: "8px", alignItems: "start", pt: "6px" }}>
      <TextField
        type="date"
        size={size}
        label={dateLabel}
        value={date}
        error={future}
        helperText={future ? t("reasons.futureDateBlocked") : undefined}
        // A past day keeps the time on screen; going back to today with no time picked means now again.
        onChange={(e) => e.target.value && onChange(e.target.value, e.target.value === todayLocalStr() ? "" : shown)}
        slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: todayLocalStr(), "aria-label": dateLabel, ...(dateTestId ? { "data-testid": dateTestId } : {}) } }}
      />
      <TextField
        type="time"
        size={size}
        label={t("invoices.pay.time")}
        value={shown}
        error={future}
        onChange={(e) => e.target.value && onChange(date, e.target.value)}
        slotProps={{ inputLabel: { shrink: true }, htmlInput: { "aria-label": t("invoices.pay.time"), style: { fontVariantNumeric: "tabular-nums" } } }}
      />
    </Box>
  );
}
