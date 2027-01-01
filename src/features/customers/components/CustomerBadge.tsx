import { useFeature } from "@/features/plan/usePlan";
import { Box, Tooltip } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "@/components/ui/pictures";
import type { CustomerTierFields } from "../api/customerTiers.api";
import type { TierPlacement } from "./TierBadge";
import { rupees } from "../lib/tierMetric";

/** What the badge reads: the level, the lifetime figures and the warnings. */
export type CustomerBadgeData = Partial<CustomerTierFields> & { status?: string | null };

const PICTURES: Record<string, IconName> = { star: "star", check: "ok", dot: "who", seed: "seed", crown: "crown", shield: "shield", bolt: "bolt", repeat: "repeat", user: "who" };

// Fixed pairs, dark words on a light fill, so the badge reads the same in light and dark mode.
const COLOURS: Record<string, [fill: string, words: string]> = {
  amber: ["#FCD34D", "#451A03"],
  brand: ["#FDE68A", "#451A03"],
  warning: ["#FED7AA", "#7C2D12"],
  success: ["#A7F3D0", "#064E3B"],
  info: ["#BAE6FD", "#0C4A6E"],
  danger: ["#FECACA", "#7F1D1D"],
  neutral: ["#E2E8F0", "#1E293B"],
};
const [RED_FILL, RED_WORDS] = COLOURS.danger;

function Mark({ icon, words, hint, testId, small }: { icon: IconName; words?: string; hint: string; testId: string; small: boolean }) {
  return (
    <Tooltip title={hint}>
      <Box component="span" role="img" aria-label={hint} data-testid={testId} sx={{ display: "inline-flex", alignItems: "center", gap: "4px", height: small ? 22 : 26, px: "7px", borderRadius: "13px", bgcolor: RED_FILL, color: RED_WORDS, fontSize: small ? 12 : 13, fontWeight: 800, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
        <Icon name={icon} size={small ? 13 : 15} />
        {words}
      </Box>
    </Tooltip>
  );
}

/**
 * One picture of a customer: colour and icon = level, then all the money they ever paid and how
 * many days they came. Red marks beside it: money owed on returned machines, broken machines.
 */
export function CustomerBadge({ customer, placement, small = false, showOwed = true }: { customer?: CustomerBadgeData | null; placement: TierPlacement; small?: boolean; showOwed?: boolean }) {
  const { t, i18n } = useTranslation();
  const levelsOn = useFeature("customers.levels");
  if (!customer || customer.tier_enabled === false || customer.tier_show_on?.[placement] === false) return null;
  if (customer.status === "Blacklisted") {
    return <Mark icon="broke" words={t("invoices.PosCustomerPanel.blocked")} hint={t("invoices.PosCustomerPanel.blocked")} testId="badge-blocked" small={small} />;
  }
  if (!levelsOn || customer.tier_level == null) return null;

  const inSinhala = Boolean(i18n.language?.startsWith("si"));
  const level = (inSinhala && customer.tier_name_si) || customer.tier_name_en || customer.tier_name || "";
  const [fill, words] = COLOURS[customer.tier_color ?? "neutral"] ?? COLOURS.neutral;
  const paid = Number(customer.lifetime_paid || 0);
  const visits = Number(customer.lifetime_visits || 0);
  const owed = Number(customer.returned_owed || 0);
  const next = customer.next_tier;
  // The server names the next level in the browser's language, not the one chosen in the app.
  const nextName = (inSinhala ? next?.name_si : next?.name_en) || next?.name || "";
  const byPoints = customer.tier_metric === "points";
  const visitWords = t("customers.badge.visits", { count: visits });
  const lines = [
    level,
    paid > 0 ? t("customers.badge.paidEver", { amount: rupees(paid) }) : "",
    visits > 0 ? visitWords : "",
    byPoints ? t("customers.badge.points", { count: Number(customer.tier_metric_value || 0), days: customer.tier_window_days ?? 180 }) : "",
    byPoints && next && next.amount_needed > 0 ? t("customers.badge.pointsToNext", { count: next.amount_needed, level: nextName }) : "",
    byPoints && next && (next.bills_needed ?? 0) > 0 ? t("customers.badge.visitsToNext", { count: next.bills_needed ?? 0, level: nextName }) : "",
  ].filter(Boolean);

  return (
    <Box component="span" sx={{ display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: "4px", maxWidth: "100%" }}>
      <Tooltip title={<Box sx={{ fontVariantNumeric: "tabular-nums" }}>{lines.map((line) => <div key={line}>{line}</div>)}</Box>}>
        <Box
          component="span"
          role="img"
          aria-label={lines.join(". ")}
          data-testid="customer-badge"
          data-level={customer.tier_level}
          sx={{ display: "inline-flex", alignItems: "center", gap: small ? "5px" : "6px", height: small ? 22 : 26, pl: "6px", pr: "10px", borderRadius: "13px", bgcolor: fill, color: words, fontSize: small ? 12 : 14, fontWeight: 800, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}
        >
          <Icon name={PICTURES[customer.tier_icon ?? ""] ?? "who"} size={small ? 14 : 17} />
          {paid > 0 ? rupees(paid) : level}
          {!small && paid > 0 && visits > 0 && <Box component="span" sx={{ fontSize: 12, fontWeight: 600 }}>{visitWords}</Box>}
        </Box>
      </Tooltip>
      {showOwed && owed > 0.009 && (
        <Mark icon="cash" words={rupees(owed)} hint={t("customers.badge.owes", { amount: rupees(owed) })} testId="badge-owes" small={small} />
      )}
      {customer.damage_warning && (
        <Mark icon="broke" hint={t("customers.badge.damage", { count: Number(customer.damage_bills || 0) })} testId="badge-damage" small={small} />
      )}
    </Box>
  );
}
