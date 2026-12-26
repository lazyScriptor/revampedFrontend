import React from "react";
import { Box, ButtonBase } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useDashboardMoney } from "@/features/accounting/utils/currency";
import type { OpenInvoiceAgeDays, OpenInvoiceBucket } from "@/features/dashboard/types";
import { BUCKETS, bucketInFilter, short } from "../../lib/figures";
import { Tip } from "../../components/Tip";
import { nums } from "../../components/look";

interface AgingBarProps {
  buckets: OpenInvoiceBucket[];
  activeAgeFilter: OpenInvoiceAgeDays;
  onSelectBucket: (olderThanDays: OpenInvoiceAgeDays) => void;
}

/** Money owed from new to old: five columns, light to dark red. Pressing one sets the age filter. */
export const AgingBar: React.FC<AgingBarProps> = ({ buckets, activeAgeFilter, onSelectBucket }) => {
  const { t } = useTranslation();
  const money = useDashboardMoney();
  const byKey = new Map(buckets.map((b) => [b.key, b]));
  const max = Math.max(0, ...buckets.map((b) => b.owed || 0));
  if (max <= 0) return null;

  return (
    <Box sx={{ display: "flex", gap: "2px", flexShrink: 0, "--plot": "48px", "@container (min-height: 380px)": { "--plot": "72px" } }}>
      {BUCKETS.map((meta) => {
        const bucket = byKey.get(meta.key);
        const owed = bucket?.owed ?? 0;
        const count = bucket?.count ?? 0;
        const on = bucketInFilter(meta.key, activeAgeFilter);
        const label = t(meta.label, meta.fallback);
        const tip = `${label}: ${money.full(owed)} (${t("dashboard.simple.bills", { count })})`;
        return (
          <Tip key={meta.key} title={tip}>
            <ButtonBase
              aria-label={tip}
              aria-pressed={activeAgeFilter === meta.filter}
              data-testid={`aging-segment-${meta.key}`}
              data-in-filter={on}
              onClick={() => onSelectBucket(meta.filter)}
              sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "stretch", borderRadius: "8px", px: "2px", "&:hover": { bgcolor: "action.hover" }, "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "text.primary" } }}
            >
              <Box component="span" sx={{ height: "var(--plot)", display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", borderBottom: "1px solid var(--gg-grey, #94A3B8)" }}>
                <Box component="span" sx={{ fontSize: 12, fontWeight: 800, lineHeight: 1.3, ...nums }}>{owed > 0 ? short(owed) : "0"}</Box>
                <Box component="span" sx={{ width: "100%", maxWidth: 48, height: `calc((var(--plot) - 18px) * ${owed / max})`, minHeight: owed > 0 ? "2px" : 0, bgcolor: meta.colour, opacity: on ? 1 : 0.3, borderRadius: "4px 4px 0 0" }} />
              </Box>
              <Box component="span" sx={{ fontSize: 12, fontWeight: 700, color: on ? "text.primary" : "text.secondary", whiteSpace: "nowrap", overflow: "hidden", ...nums }}>{label}</Box>
              <Box component="span" sx={{ fontSize: 12, color: "text.secondary", whiteSpace: "nowrap", overflow: "hidden", ...nums }}>{t("dashboard.simple.bills", { count })}</Box>
            </ButtonBase>
          </Tip>
        );
      })}
    </Box>
  );
};
