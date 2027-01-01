import { useFeature } from "@/features/plan/usePlan";
import { Box, Chip } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useTierSummary } from "../hooks/useCustomerTiers";

interface TierFilterChipsProps {
  /** "" = all, "unranked", or a tier level as a string ("1"). */
  value: string;
  onChange: (next: string) => void;
  /** Optional per-level counts shown on the chips (for example a report's by-tier summary). */
  counts?: Record<number, number>;
  dense?: boolean;
}

/** Horizontal-scrolling tier filter chips (single row on mobile, wraps from 600px up). */
export function TierFilterChips({ value, onChange, counts, dense = false }: TierFilterChipsProps) {
  const { t } = useTranslation();
  const { data } = useTierSummary();

  const levelsOn = useFeature("customers.levels");
  if (!levelsOn || (data && data.enabled === false)) return null;
  const tiers = data?.tiers ?? [];
  if (tiers.length === 0) return null;

  const chip = (key: string, label: string, count?: number) => {
    const active = value === key;
    return (
      <Chip
        key={key || "all"}
        size={dense ? "small" : "medium"}
        clickable
        color={active ? "primary" : "default"}
        variant={active ? "filled" : "outlined"}
        label={count != null ? `${label} · ${count}` : label}
        onClick={() => onChange(active && key !== "" ? "" : key)}
        aria-pressed={active}
        sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums", flexShrink: 0 }}
      />
    );
  };

  return (
    <Box
      role="group"
      aria-label={t("customers.tiers.filterLabel")}
      sx={{
        display: "flex",
        gap: 0.75,
        flexWrap: { xs: "nowrap", sm: "wrap" },
        overflowX: { xs: "auto", sm: "visible" },
        pb: { xs: 0.5, sm: 0 },
        minWidth: 0,
      }}
    >
      {chip("", t("customers.tiers.filterAll"))}
      {tiers.map((tier) => chip(String(tier.level), tier.name, counts?.[tier.level]))}
      {chip("unranked", t("customers.tiers.unrankedShort"))}
    </Box>
  );
}
