// Optional bill date/time for entering a bill after the fact (a paper bill
// written while the system was down, a late entry). Shows "Today" / "Change"
// with a calendar icon so everyday bills stay one glance away.
import { useState } from "react";
import { Box, Button, ButtonBase, TextField, Typography, alpha, useTheme } from "@mui/material";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import { useTranslation } from "react-i18next";
import { formatDateTime } from "@/lib/dates";

/** "YYYY-MM-DDTHH:mm" in the browser's local time, for <input type="datetime-local">. */
export const toLocalInputValue = (d: Date): string => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

interface BillDateControlProps {
  /** Local "YYYY-MM-DDTHH:mm", or null for "now". */
  value: string | null;
  onChange: (value: string | null) => void;
  /** Sets every cart line's out date to the bill's day. */
  onApplyToLines?: (day: string) => void;
  hasLines: boolean;
}

export function BillDateControl({ value, onChange, onApplyToLines, hasLines }: BillDateControlProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [open, setOpen] = useState(value !== null);
  const nowValue = toLocalInputValue(new Date());
  const isFuture = value !== null && value > nowValue;
  const dayWords = { today: t("time.today"), yesterday: t("time.yesterday") };
  const border = (theme.palette as any).border?.subtle || theme.palette.divider;

  if (!open) {
    return (
      <ButtonBase
        type="button"
        aria-label={t("invoices.BillDateControl.billDateNow")}
        onClick={() => {
          setOpen(true);
          onChange(nowValue);
        }}
        sx={{
          width: "100%",
          minHeight: 44,
          px: 1.5,
          py: 0.75,
          borderRadius: "10px",
          border: `1px solid ${border}`,
          bgcolor: "background.paper",
          display: "flex",
          alignItems: "center",
          gap: 1,
          textAlign: "left",
          transition: "border-color 150ms, background-color 150ms",
          "&:hover": {
            borderColor: theme.palette.primary.main,
            bgcolor: alpha(theme.palette.primary.main, 0.04),
          },
        }}
      >
        <CalendarTodayOutlinedIcon sx={{ fontSize: 18, color: "primary.main", flexShrink: 0 }} />
        <Typography component="span" sx={{ flex: 1, fontSize: "14px", fontWeight: 600, color: "text.primary" }}>
          {t("time.today")}
        </Typography>
        <Typography component="span" sx={{ fontSize: "13px", fontWeight: 700, color: "primary.dark" }}>
          {t("invoices.VisualPanel.change")}
        </Typography>
      </ButtonBase>
    );
  }

  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: "10px",
        border: `1px solid ${border}`,
        bgcolor: "background.paper",
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mb: 1 }}>
        <CalendarTodayOutlinedIcon sx={{ fontSize: 17, color: "primary.main" }} />
        <Typography sx={{ fontSize: "13px", color: "text.secondary", fontWeight: 700 }}>
          {t("invoices.BillDateControl.title")}
        </Typography>
      </Box>
      <TextField
        type="datetime-local"
        size="small"
        fullWidth
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        error={isFuture}
        helperText={isFuture ? t("invoices.BillDateControl.noFuture") : t("invoices.BillDateControl.hint")}
        slotProps={{
          htmlInput: {
            max: nowValue,
            "aria-label": t("invoices.BillDateControl.title"),
            style: { fontVariantNumeric: "tabular-nums" },
          },
        }}
      />
      {value && !isFuture && (
        <Typography sx={{ display: "block", mt: 0.75, fontSize: "12.5px", color: "warning.dark", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
          {t("invoices.BillDateControl.willShow", { when: formatDateTime(new Date(value).toISOString(), dayWords) })}
        </Typography>
      )}
      <Box sx={{ display: "flex", gap: 1, mt: 1, flexWrap: "wrap" }}>
        {hasLines && onApplyToLines && value && !isFuture && (
          <Button
            size="small"
            variant="outlined"
            onClick={() => onApplyToLines(value.slice(0, 10))}
            sx={{ minHeight: 40, textTransform: "none", fontWeight: 600 }}
          >
            {t("invoices.BillDateControl.applyToLines")}
          </Button>
        )}
        <Button
          size="small"
          color="inherit"
          onClick={() => {
            onChange(null);
            setOpen(false);
          }}
          sx={{ minHeight: 40, textTransform: "none", fontWeight: 600 }}
        >
          {t("invoices.BillDateControl.useNow")}
        </Button>
      </Box>
    </Box>
  );
}
