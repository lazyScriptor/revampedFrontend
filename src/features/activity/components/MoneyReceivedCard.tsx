import { Box, Paper, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import type { ActivityMoney } from "../types";

const rs = (n: number) => `Rs. ${Number(n || 0).toLocaleString()}`;

/**
 * What customers paid in the chosen dates. The server counts it from the payments themselves, the same
 * way as the dashboard and Accounting, so the three pages agree.
 */
export function MoneyReceivedCard({ money }: { money?: ActivityMoney | null }) {
  const { t } = useTranslation();
  if (!money) return null;
  return (
    <Paper
      data-testid="money-received"
      variant="outlined"
      sx={{ px: 2, py: 1.25, borderRadius: 2.5, display: "flex", alignItems: "baseline", flexWrap: "wrap", columnGap: 3, rowGap: 0.25, fontVariantNumeric: "tabular-nums" }}
    >
      <Box>
        <Typography variant="body2" sx={{ fontWeight: 700, color: "text.secondary" }}>
          {t("dashboard.simple.moneyIn")}
        </Typography>
        <Typography sx={{ fontSize: "1.75rem", fontWeight: 900, lineHeight: 1.15 }}>{rs(money.received)}</Typography>
      </Box>
      {money.given_back > 0 && (
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          {t("dashboard.simple.in")} <b>{rs(money.in)}</b>
          {"  −  "}
          {t("dashboard.simple.refunds")} <b>{rs(money.given_back)}</b>
        </Typography>
      )}
    </Paper>
  );
}
