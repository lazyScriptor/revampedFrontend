import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "@/components/ui/pictures";
import { TONES } from "@/features/invoices/components/billWindow/parts";
import { PayInPartsButton, PlanLine } from "./PayInParts";
import type { CustomerRisk, RiskLevel } from "./risk.api";

const FACE: Record<RiskLevel, { tone: keyof typeof TONES; icon: IconName }> = {
  green: { tone: "back", icon: "ok" },
  yellow: { tone: "out", icon: "cash" },
  red: { tone: "late", icon: "broke" },
};
const NUM = { fontVariantNumeric: "tabular-nums" } as const;
const rs = (n: number) => `Rs. ${Math.round(n).toLocaleString("en-LK")}`;

/** The customer's colour for a new bill, with the reason in a few words. */
export function RiskCard({ risk, customerId, warnOnly = false }: { risk: CustomerRisk; customerId?: number; warnOnly?: boolean }) {
  const { t } = useTranslation();
  const { tone, icon } = FACE[risk.level];
  const newcomer = risk.is_new && risk.level === "green";
  const title = newcomer ? t("risk.new") : t(`risk.${risk.level}`);
  const hint = newcomer ? t("risk.newHint") : risk.reason === "blocked" ? "" : risk.level === "green" ? "" : warnOnly && risk.level === "red" ? t("risk.redWarnHint") : t(`risk.${risk.level}Hint`);
  return (
    <Box data-testid="risk-card" data-level={risk.level} role="status" sx={{ borderRadius: "12px", p: "12px", ...(newcomer ? TONES.plain : TONES[tone]), display: "flex", gap: "10px", ...NUM }}>
      <Box component="span" sx={{ flexShrink: 0, lineHeight: 0, mt: "1px" }}>
        <Icon name={newcomer ? "nic" : icon} size={26} />
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Box sx={{ fontWeight: 800, fontSize: 17, lineHeight: 1.3 }}>{title}</Box>
        {customerId !== undefined && risk.customer_id !== customerId && risk.level !== "green" && <Box sx={{ fontSize: 14, fontWeight: 700 }}>{t("risk.forName", { name: risk.name })}</Box>}
        {risk.level !== "green" && risk.owes > 0 && (
          <Box sx={{ fontSize: 15, fontWeight: 700, mt: "2px" }}>
            {t("risk.toPay")} {rs(risk.owes)}
          </Box>
        )}
        {risk.plan && <Box sx={{ my: "6px" }}><PlanLine plan={risk.plan} /></Box>}
        {risk.level !== "green" && risk.days > 0 && !risk.plan && <Box sx={{ fontSize: 14, fontWeight: 600 }}>{t("risk.days", { count: risk.days })}</Box>}
        {risk.reason === "limit" && <Box sx={{ fontSize: 14, fontWeight: 600 }}>{t("risk.overLimit", { limit: rs(risk.limit) })}</Box>}
        {hint && <Box sx={{ fontSize: 14, fontWeight: 600, mt: "3px" }}>{hint}</Box>}
        {customerId !== undefined && risk.level !== "green" && risk.reason !== "blocked" && (
          <Box sx={{ mt: "8px" }}><PayInPartsButton customerId={risk.customer_id} name={risk.name} owes={risk.owes} bills={risk.bills} plan={risk.plan} /></Box>
        )}
      </Box>
    </Box>
  );
}
