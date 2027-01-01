import { useFeature } from "@/features/plan/usePlan";
import { useEffect, useState } from "react";
import { Box, Button, TextField, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/ui/pictures";
import { SkeletonListRows } from "@/components/ui/loading";
import { Choice, OnOff, Section } from "@/features/invoices/billPrint/settingParts";
import { ApprovalPinSection } from "@/features/retail/approval/ApprovalPinSection";
import { useIdReader, useSaveIdReader } from "../photos/idReader.api";
import { useRiskSettings, useSaveRiskSettings, type RiskMode, type RiskSettings } from "./risk.api";

type NumberKey = "warnDays" | "stopDays" | "limitMin" | "limitMax";

/** Settings → New bill rules: what happens when a late customer wants another bill. */
export default function RiskSettingsPage() {
  const { t } = useTranslation();
  const { data } = useRiskSettings();
  const save = useSaveRiskSettings();
  const [numbers, setNumbers] = useState<Record<NumberKey, string> | null>(null);
  useEffect(() => {
    if (data) setNumbers({ warnDays: String(data.warnDays), stopDays: String(data.stopDays), limitMin: String(data.limitMin), limitMax: String(data.limitMax) });
  }, [data]);

  const n = (k: NumberKey) => Number(numbers?.[k] || NaN);
  const badDays = !(n("warnDays") >= 1 && n("stopDays") > n("warnDays"));
  const badLimit = !(n("limitMin") >= 0 && n("limitMax") >= n("limitMin"));
  const changed = Boolean(data && numbers && (Object.keys(numbers) as NumberKey[]).some((k) => n(k) !== data[k]));
  const field = (k: NumberKey, label: string, unit: string, error: boolean) => (
    <TextField
      label={label}
      value={numbers?.[k] ?? ""}
      error={error}
      onChange={(e) => setNumbers((p) => p && { ...p, [k]: e.target.value.replace(/\D/g, "").slice(0, 7) })}
      sx={{ flex: "1 1 130px" }}
      slotProps={{ htmlInput: { inputMode: "numeric", "data-testid": k, style: { fontVariantNumeric: "tabular-nums", fontSize: 19, fontWeight: 700 } }, input: { endAdornment: <Box component="span" sx={{ color: "text.secondary" }}>{unit}</Box> } }}
    />
  );
  const modes: { value: RiskMode; label: string; hint: string }[] = [
    { value: "off", label: t("risk.modeOff"), hint: t("risk.modeOffHint") },
    { value: "warn", label: t("risk.modeWarn"), hint: t("risk.modeWarnHint") },
    { value: "block", label: t("risk.modeBlock"), hint: t("risk.modeBlockHint") },
  ];
  const reader = useIdReader().data;
  const saveReader = useSaveIdReader();
  const riskOn = useFeature("customers.risk");
  const returnDayOn = useFeature("invoices.return_day");
  const set = (patch: Partial<RiskSettings>) => save.mutate(patch);

  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", pb: 3 }}>
      <Box sx={{ maxWidth: 720, mx: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: "12px", minHeight: 40 }}>
          <Icon name="who" size={30} />
          <Typography component="h1" sx={{ fontSize: 24, fontWeight: 800, flex: 1 }}>{t("risk.settingsTitle")}</Typography>
          <Box role="status" sx={{ fontWeight: 700, color: save.isError ? "error.main" : "var(--gg-good, #047857)" }}>
            {save.isError ? t("risk.notSaved") : save.isSuccess ? t("risk.saved") : ""}
          </Box>
        </Box>
        {!data || !numbers ? (
          <SkeletonListRows rows={4} />
        ) : (
          <>
            {riskOn && <><Section title={t("risk.modeTitle")}>
              <Box role="radiogroup" aria-label={t("risk.modeTitle")} sx={{ display: "flex", gap: "12px" }}>
                {modes.map((m) => <Choice key={m.value} testId={`mode-${m.value}`} chosen={data.mode === m.value} label={m.label} onClick={() => set({ mode: m.value })} />)}
              </Box>
              <Typography sx={{ mt: "12px", fontWeight: 600, color: "text.secondary" }}>{modes.find((m) => m.value === data.mode)?.hint}</Typography>
            </Section>
            <ApprovalPinSection title={t("risk.codeTitle")} hint={t("risk.codeHint")} />
            <Section title={t("risk.daysTitle")}>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
                {field("warnDays", t("risk.yellowAfter"), t("risk.dayUnit"), badDays)}
                {field("stopDays", t("risk.redAfter"), t("risk.dayUnit"), badDays)}
              </Box>
              {badDays && <Typography color="error" sx={{ mt: 1, fontWeight: 600 }}>{t("risk.badDays")}</Typography>}
              <Typography component="h2" sx={{ fontSize: 17, fontWeight: 800, mt: "20px" }}>{t("risk.limitTitle")}</Typography>
              <Typography sx={{ mb: "12px", color: "text.secondary" }}>{t("risk.limitHint")}</Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
                {field("limitMin", t("risk.limitMin"), "Rs.", badLimit)}
                {field("limitMax", t("risk.limitMax"), "Rs.", badLimit)}
              </Box>
              {badLimit && <Typography color="error" sx={{ mt: 1, fontWeight: 600 }}>{t("risk.badLimit")}</Typography>}
              <Button
                variant="contained"
                disableElevation
                disabled={!changed || badDays || badLimit || save.isPending}
                onClick={() => set({ warnDays: n("warnDays"), stopDays: n("stopDays"), limitMin: n("limitMin"), limitMax: n("limitMax") })}
                sx={{ mt: "14px", minHeight: 50, minWidth: 130, borderRadius: "12px", fontWeight: 800 }}
              >
                {t("risk.save")}
              </Button>
            </Section></>}
            {reader && (
              <Section title={t("customerForm.new")}>
                <OnOff testId="card-reader" icon="nic" label={t("customerForm.readerSwitch")} on={reader.mode !== "off"} onChange={(on) => saveReader.mutate(!on ? "off" : reader.can_read_customers ? "on" : "test")} />
                <Typography sx={{ mt: "8px", color: saveReader.isError ? "error.main" : "text.secondary", fontWeight: 600 }}>
                  {!reader.has_key ? t("customerForm.readerNoKey") : reader.can_read_customers ? t("customerForm.readerHint") : t("customerForm.readerTest")}
                </Typography>
              </Section>
            )}
            {returnDayOn && <Section title={t("nav.invoices")}>
              <OnOff testId="ask-return-day" icon="cal" label={t("risk.askReturnDay")} on={data.askReturnDay} onChange={(askReturnDay) => set({ askReturnDay })} />
            </Section>}
          </>
        )}
      </Box>
    </Box>
  );
}
