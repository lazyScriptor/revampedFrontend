import { faded } from "@/app/tones";
import React from "react";
import { Box, Tooltip, Typography } from "@mui/material";
import MonetizationOnOutlinedIcon from "@mui/icons-material/MonetizationOnOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import { useTranslation } from "react-i18next";
import { useDashboardMoney } from "@/features/accounting/utils/currency";
import { C } from "../../components/look";

interface PaymentReturnIconsProps {
  isUnpaid: boolean;
  hasItemsOut: boolean;
  unitsOut: number;
  owed: number;
}

export const PaymentReturnIcons: React.FC<PaymentReturnIconsProps> = ({
  isUnpaid,
  hasItemsOut,
  unitsOut,
  owed,
}) => {
  const { t } = useTranslation();
  const money = useDashboardMoney();

  const moneyTooltip = isUnpaid
    ? t("dashboard.openInvoices.statusUnpaid", {
        amount: money.full(owed),
        defaultValue: `Unpaid: ${money.full(owed)}`,
      })
    : t("dashboard.openInvoices.statusPaid", "Fully paid");

  const itemsTooltip = hasItemsOut
    ? t("dashboard.openInvoices.statusItemsOut", {
        count: unitsOut,
        defaultValue: `${unitsOut} unit(s) still out`,
      })
    : t("dashboard.openInvoices.statusAllBack", "All items returned");

  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, flexShrink: 0 }}>
      <Tooltip title={moneyTooltip}>
        <Box
          aria-label={moneyTooltip}
          data-status={isUnpaid ? "unpaid" : "paid"}
          sx={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 28,
            height: 28,
            borderRadius: "6px",
            bgcolor: isUnpaid ? C.outSoft : C.inSoft,
            color: isUnpaid ? C.out : C.in,
            border: `1px solid ${faded(isUnpaid ? C.out : C.in, 20)}`,
          }}
        >
          <MonetizationOnOutlinedIcon sx={{ fontSize: 15 }} />
        </Box>
      </Tooltip>

      <Tooltip title={itemsTooltip}>
        <Box
          aria-label={itemsTooltip}
          data-status={hasItemsOut ? "out" : "returned"}
          sx={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 0.35,
            minWidth: 28,
            height: 28,
            px: hasItemsOut ? 0.65 : 0,
            borderRadius: "6px",
            bgcolor: hasItemsOut ? C.warnSoft : C.inSoft,
            color: hasItemsOut ? C.warn : C.in,
            border: `1px solid ${faded(hasItemsOut ? C.warn : C.in, 20)}`,
          }}
        >
          <Inventory2OutlinedIcon sx={{ fontSize: 14 }} />
          {hasItemsOut && (
            <Typography
              component="span"
              sx={{
                fontSize: "0.68rem",
                fontWeight: 800,
                lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {unitsOut}
            </Typography>
          )}
        </Box>
      </Tooltip>
    </Box>
  );
};
