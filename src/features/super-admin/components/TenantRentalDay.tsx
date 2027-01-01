import { useEffect, useState } from "react";
import { Alert, Box, Button, FormControlLabel, Switch, TextField, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { dayLengthParts, graceFromDayLength } from "@/features/tenant/rentalDay";
import { useSaveTenantRentalDay, useTenantRentalDay } from "@/features/tenant/useRentalDay";
import { RentalDayExplain, RentalDayHeadline } from "@/features/tenant/RentalDayText";

const FIELD = {
  width: 120,
  "& .MuiOutlinedInput-root": { color: "#f1f5f9", bgcolor: "transparent", "& fieldset": { borderColor: "#334155" }, "&:hover fieldset": { borderColor: "#475569" }, "&.Mui-focused fieldset": { borderColor: "#f59e0b" } },
  "& .MuiOutlinedInput-input": { color: "#f1f5f9", WebkitTextFillColor: "#f1f5f9", fontVariantNumeric: "tabular-nums" },
  "& .MuiInputLabel-root": { color: "#94a3b8" },
  "& .MuiInputLabel-root.Mui-focused": { color: "#f59e0b" },
};

/** Super admin: how long one rental day is for this shop (24 hours plus a return grace). Saves on its own. */
export function TenantRentalDay({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const { data } = useTenantRentalDay(tenantId);
  const save = useSaveTenantRentalDay();
  const [hours, setHours] = useState("24");
  const [minutes, setMinutes] = useState("0");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!data) return;
    const p = dayLengthParts(data.grace_minutes);
    setHours(String(p.hours));
    setMinutes(String(p.minutes));
  }, [data]);

  const grace = graceFromDayLength(hours, minutes);
  const dirty = data !== undefined && grace !== null && grace !== data.grace_minutes;

  return (
    <Box data-testid="tenant-rental-day" sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Typography sx={{ color: "#f1f5f9", fontWeight: 800 }}>{t("rentalDay.oneDayEquals")}</Typography>
        <TextField
          size="small"
          type="number"
          label={t("rentalDay.hours")}
          value={hours}
          onChange={(e) => { setSaved(false); setHours(e.target.value); }}
          slotProps={{ htmlInput: { min: 24, max: 36, step: 1, inputMode: "numeric" } }}
          sx={FIELD}
        />
        <TextField
          size="small"
          type="number"
          label={t("rentalDay.minutes")}
          value={minutes}
          onChange={(e) => { setSaved(false); setMinutes(e.target.value); }}
          slotProps={{ htmlInput: { min: 0, max: 59, step: 1, inputMode: "numeric" } }}
          sx={FIELD}
        />
        <Button
          variant="contained"
          size="small"
          disabled={!dirty || save.isPending}
          onClick={() => grace !== null && save.mutate({ tenantId, graceMinutes: grace }, { onSuccess: () => setSaved(true) })}
          sx={{ textTransform: "none", fontWeight: 800, bgcolor: "#f59e0b", color: "#0f172a", "&:hover": { bgcolor: "#fbbf24" } }}
        >
          {t("rentalDay.save")}
        </Button>
      </Box>
      {grace === null ? (
        <Alert severity="warning" sx={{ py: 0 }}>{t("rentalDay.invalid")}</Alert>
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
          <RentalDayHeadline graceMinutes={grace} sx={{ color: "#fbbf24", fontWeight: 800 }} />
          <RentalDayExplain graceMinutes={grace} variant="caption" sx={{ color: "#94a3b8", fontSize: "0.74rem", lineHeight: 1.5 }} />
        </Box>
      )}
      <Typography variant="caption" sx={{ color: "#64748b", fontSize: "0.72rem" }}>{t("rentalDay.appliesNote")}</Typography>
      <FormControlLabel
        control={
          <Switch
            checked={data?.only_days_used === true}
            disabled={!data || save.isPending}
            onChange={(e) => save.mutate({ tenantId, onlyDaysUsed: e.target.checked }, { onSuccess: () => setSaved(true) })}
            sx={{ "& .MuiSwitch-track": { bgcolor: "#64748b" }, "& .Mui-checked": { color: "#f59e0b !important" }, "& .Mui-checked + .MuiSwitch-track": { bgcolor: "#f59e0b !important" } }}
          />
        }
        label={t("rentalDay.earlySwitch")}
        sx={{ color: "#f1f5f9", "& .MuiFormControlLabel-label": { fontWeight: 700, fontSize: "0.9rem" } }}
      />
      <Typography variant="caption" sx={{ color: "#94a3b8", fontSize: "0.74rem" }}>{t("rentalDay.earlyExample")}</Typography>
      {saved && <Alert severity="success" sx={{ py: 0 }}>{t("rentalDay.saved")}</Alert>}
      {save.isError && <Alert severity="error" sx={{ py: 0 }}>{t("rentalDay.saveFailed")}</Alert>}
    </Box>
  );
}
