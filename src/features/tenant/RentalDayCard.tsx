import { Box, Paper, Skeleton, Typography } from "@mui/material";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import { useTranslation } from "react-i18next";
import { useShopRentalDay } from "./useRentalDay";
import { RentalDayExplain, RentalDayHeadline } from "./RentalDayText";

/** The shop's own view of the length of a rental day. Only GearGrid can change it. */
export function RentalDayCard() {
  const { t } = useTranslation();
  const { data, isLoading } = useShopRentalDay();
  return (
    <Paper variant="outlined" data-testid="rental-day-card" sx={{ p: 2, borderRadius: 2, display: "flex", gap: 1.5, alignItems: "flex-start" }}>
      <AccessTimeOutlinedIcon color="primary" sx={{ mt: 0.25 }} />
      <Box sx={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 0.5 }}>
        <Typography sx={{ fontWeight: 800 }}>{t("rentalDay.title")}</Typography>
        {isLoading || !data ? (
          <Skeleton width={220} />
        ) : (
          <>
            <RentalDayHeadline graceMinutes={data.grace_minutes} sx={{ fontWeight: 800, fontSize: "1.05rem" }} />
            <RentalDayExplain graceMinutes={data.grace_minutes} variant="body2" color="text.secondary" />
            <Typography data-testid="early-return-rule" variant="body2" sx={{ fontWeight: 700 }}>
              {t(data.only_days_used ? "rentalDay.earlyUsed" : "rentalDay.earlyAll")}
            </Typography>
          </>
        )}
        <Typography variant="caption" color="text.secondary">
          {t("rentalDay.shopReadOnly")}
        </Typography>
      </Box>
    </Paper>
  );
}
