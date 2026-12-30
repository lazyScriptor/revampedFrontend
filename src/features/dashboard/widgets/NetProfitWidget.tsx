import { Box, Button, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useDashboardMoney } from "@/features/accounting/utils/currency";
import { useAuthStore } from "@/stores/useAuthStore";
import { useDashboardKPIs } from "../hooks/useDashboardHooks";
import { moneyParts, num, plain, type MoneyPart } from "../lib/figures";
import { DashCard } from "../components/DashCard";
import { DataTable } from "../components/DataTable";
import { WIDGET_META } from "../components/widgetMeta";
import { C, nums } from "../components/look";

const PARTS: Record<MoneyPart, { word: string; sign: string; colour: string }> = {
  in: { word: "dashboard.simple.in", sign: "+", colour: C.in },
  spent: { word: "dashboard.simple.spent", sign: "−", colour: C.out },
  wear: { word: "dashboard.simple.wear", sign: "−", colour: C.grey },
};

export default function NetProfitWidget() {
  const { t } = useTranslation();
  const { full } = useDashboardMoney();
  const { data, isLoading, isError, isFetching, refetch } = useDashboardKPIs();
  const meta = WIDGET_META.net_profit_kpi;

  const navigate = useNavigate();
  const mayAdd = useAuthStore((s) => s.hasPermission("accounting:view"));

  const net = num(data?.netProfit);
  // No spending written down: what is left is not known, so no number is shown for it.
  const unknown = data?.expensesEntered === false;
  const lost = net < 0;
  const parts = data ? moneyParts(data) : [];
  const max = Math.max(1, Math.abs(net), ...parts.map((p) => Math.abs(p.value)));

  const row = (key: string, sign: string, word: string, value: number, colour: string, result: boolean, tall: boolean) => (
    <Box
      key={key}
      data-testid={`sum-${key}`}
      aria-label={`${word}: ${full(value)}`}
      sx={{
        display: "grid",
        gridTemplateColumns: result ? "12px max-content minmax(0, 1fr) max-content" : "12px minmax(0, max-content) minmax(24px, 1fr) max-content",
        "@container (min-width: 260px)": { gridTemplateColumns: "12px 92px minmax(0, 1fr) max-content" },
        alignItems: "center",
        gap: "6px",
        minHeight: tall ? 36 : result ? 26 : 16,
        borderTop: result && parts.length ? "1px solid" : 0,
        borderColor: "divider",
      }}
    >
      <Box component="span" aria-hidden="true" sx={{ fontWeight: 800, fontSize: 14, color: "text.secondary" }}>{sign}</Box>
      <Typography component="span" sx={{ fontSize: tall ? 15 : 12, fontWeight: 700, lineHeight: 1.15 }}>{word}</Typography>
      <Box component="span" sx={{ height: tall ? 18 : 8 }}>
        <Box component="span" sx={{ display: "block", height: "100%", width: `${value ? Math.max(2, (Math.abs(value) / max) * 100) : 0}%`, bgcolor: colour, borderRadius: "0 4px 4px 0" }} />
      </Box>
      <Typography component="span" sx={{ fontSize: result ? (tall ? 24 : "min(20px, 9cqw)") : tall ? 16 : 12, fontWeight: 800, textAlign: "right", whiteSpace: "nowrap", lineHeight: 1.1, ...nums }}>
        {result ? full(value) : plain(value)}
      </Typography>
    </Box>
  );

  const notEntered = (tall: boolean) => (
    <Box data-testid="spending-not-entered" sx={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: tall ? "16px" : "6px", height: tall ? "auto" : "100%" }}>
      {row("in", "+", t("dashboard.simple.in"), num(data?.totalRevenue), C.in, false, tall)}
      <Box sx={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <Box component="span" aria-hidden="true" sx={{ width: 12, fontWeight: 800, fontSize: 14, color: "text.secondary" }}>−</Box>
        <Typography component="span" sx={{ flex: 1, fontSize: tall ? 15 : 13, fontWeight: 700, lineHeight: 1.2 }}>{t("dashboard.simple.spentNotEntered")}</Typography>
        {mayAdd && (
          <Button
            variant="outlined"
            color="secondary"
            startIcon={<AddIcon />}
            onClick={() => navigate({ to: "/accounting", search: { tab: "expenses" } as any })}
            sx={{ minHeight: tall ? 44 : 38, px: "10px", borderRadius: "10px", textTransform: "none", fontWeight: 800, whiteSpace: "nowrap", flexShrink: 0 }}
          >
            {t("dashboard.simple.addSpending")}
          </Button>
        )}
      </Box>
    </Box>
  );

  const sum = (tall: boolean) => unknown ? notEntered(tall) : (
    <Box sx={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: tall ? "8px" : "1px", height: tall ? "auto" : "100%" }}>
      {parts.map((p) => row(p.key, PARTS[p.key].sign, t(PARTS[p.key].word), p.value, PARTS[p.key].colour, false, tall))}
      {row("left", "=", t(lost ? "dashboard.simple.lost" : "dashboard.simple.stays"), net, lost ? C.out : "primary.main", true, tall)}
    </Box>
  );

  const figures = data
    ? [
        ...(unknown ? parts.filter((p) => p.key === "in") : parts).map((p) => ({ name: t(PARTS[p.key].word), value: p.value })),
        ...(unknown ? [] : [{ name: t(lost ? "dashboard.simple.lost" : "dashboard.simple.stays"), value: net }]),
        // Already taken out of "In" and "Spent"; shown only when there are any.
        ...(num(data.totalRefunds) ? [{ name: t("dashboard.simple.refunds"), value: num(data.totalRefunds) }] : []),
        ...(num(data.capitalPurchases) ? [{ name: t("dashboard.simple.assets"), value: num(data.capitalPurchases) }] : []),
      ]
    : [];

  return (
    <DashCard
      icon={meta.icon}
      title={t(meta.title)}
      covers="filter"
      wholeShop
      loading={isLoading}
      error={isError && !data}
      onRetry={() => refetch()}
      busy={isFetching}
      big={
        <Box sx={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: 720, mx: "auto" }}>
          {sum(true)}
          <DataTable
            rows={figures}
            rowKey={(f) => f.name}
            fields={[
              { label: meta ? t(meta.title) : "", value: (f) => f.name },
              { label: `${t("dashboard.simple.amount")} (${full(0).split(" ")[0]})`, value: (f) => f.value, show: (f) => plain(f.value), right: true },
            ]}
          />
        </Box>
      }
    >
      {sum(false)}
    </DashCard>
  );
}
