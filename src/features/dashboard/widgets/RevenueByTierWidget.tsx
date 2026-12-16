import { useTranslation } from "react-i18next";
import { useNavigate } from "@tanstack/react-router";
import StarsOutlinedIcon from "@mui/icons-material/StarsOutlined";
import { Box, Skeleton, Typography, alpha, useTheme } from "@mui/material";
import { useTierSummary } from "@/features/customers/hooks/useCustomerTiers";

export default function RevenueByTierWidget() {
  const { t } = useTranslation();
  const theme = useTheme();
  const navigate = useNavigate();
  const { data, isLoading } = useTierSummary();
  const rows = data?.tiers || [];
  const maxRevenue = Math.max(1, ...rows.map((r) => Number(r.metric_total || 0)));

  return (
    <Box
      sx={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        minHeight: 0,
      }}
    >
      <Box
        sx={{
          px: 2,
          py: 1.25,
          borderBottom: 1,
          borderColor: "divider",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          flexShrink: 0,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
          <StarsOutlinedIcon fontSize="small" sx={{ color: "primary.main" }} />
          <Typography
            variant="caption"
            sx={{
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "text.primary",
            }}
            noWrap
          >
            {t("dashboard.widgets.revenueByTier")}
          </Typography>
        </Box>
        {data && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}
          >
            {t("customers.tiers.lastNDays", { days: data.window_days })}
          </Typography>
        )}
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", p: 1.25 }}>
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} variant="rectangular" height={38} sx={{ borderRadius: 1, mb: 1 }} />
          ))
        ) : rows.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ p: 1 }}>
            {t("reports.Performance.noData")}
          </Typography>
        ) : (
          rows.map((r) => {
            const share = Math.max(2, Math.round((Number(r.metric_total || 0) / maxRevenue) * 100));
            return (
              <Box
                key={r.level}
                onClick={() => navigate({ to: "/customers", search: { tier: String(r.level) } as any })}
                sx={{
                  position: "relative",
                  mb: 0.75,
                  borderRadius: 1.5,
                  overflow: "hidden",
                  cursor: "pointer",
                  border: `1px solid ${theme.palette.divider}`,
                  "&:hover": { bgcolor: alpha(theme.palette.primary.main, 0.04) },
                }}
              >
                <Box
                  sx={{
                    position: "absolute",
                    inset: 0,
                    width: `${share}%`,
                    bgcolor: "primary.main",
                    opacity: 0.13,
                  }}
                />
                <Box
                  sx={{
                    position: "relative",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    gap: 1,
                    px: 1.25,
                    py: 0.75,
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: "text.primary" }} noWrap>
                      {r.name}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                      noWrap
                    >
                      {r.customer_count} {t("customers.tiers.customersWord")} ({r.customer_share_pct}%)
                      {r.owed_total > 0
                        ? ` · ${t("customers.tiers.owedShort")} LKR ${Math.round(r.owed_total).toLocaleString()}`
                        : ""}
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: "right", flexShrink: 0 }}>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums", color: "text.primary" }}
                    >
                      LKR {Math.round(r.metric_total).toLocaleString()}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {r.revenue_share_pct}%
                    </Typography>
                  </Box>
                </Box>
              </Box>
            );
          })
        )}
      </Box>
    </Box>
  );
}
