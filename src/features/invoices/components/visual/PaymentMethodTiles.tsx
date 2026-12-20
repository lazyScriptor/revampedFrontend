import { Box, ButtonBase, Typography, alpha, useTheme } from "@mui/material";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import ReceiptOutlinedIcon from "@mui/icons-material/ReceiptOutlined";
import { useTranslation } from "react-i18next";
import { METHOD_LABELS, PAYMENT_METHODS, type PaymentMethod } from "../../lib/paymentMethods";

interface PaymentMethodTilesProps {
  value: string;
  onChange: (method: PaymentMethod) => void;
  label?: string;
  /** Semantic accent colour for selected tile (defaults to theme primary). */
  accent?: "primary" | "success" | "error";
}

function methodIcon(m: PaymentMethod) {
  switch (m) {
    case "Cash":
      return <PaymentsOutlinedIcon sx={{ fontSize: 20 }} />;
    case "Card":
      return <CreditCardOutlinedIcon sx={{ fontSize: 20 }} />;
    case "Transfer":
      return <AccountBalanceOutlinedIcon sx={{ fontSize: 20 }} />;
    case "Cheque":
      return <ReceiptOutlinedIcon sx={{ fontSize: 20 }} />;
  }
}

/**
 * Icon + label tiles for choosing how money moves (cash note, card, bank, cheque).
 * Every tile has an icon, a text label, and a >=44px tap target.
 */
export function PaymentMethodTiles({
  value,
  onChange,
  label,
  accent = "primary",
}: PaymentMethodTilesProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const border = (theme.palette as any).border?.subtle || theme.palette.divider;
  const accentColor =
    accent === "success"
      ? theme.palette.success.main
      : accent === "error"
        ? theme.palette.error.main
        : theme.palette.primary.main;
  const accentInk =
    accent === "success"
      ? theme.palette.success.dark
      : accent === "error"
        ? theme.palette.error.dark
        : theme.palette.primary.dark;

  return (
    <Box
      role="radiogroup"
      aria-label={label}
      sx={{
        display: "grid",
        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
        gap: 0.75,
      }}
    >
      {PAYMENT_METHODS.map((m) => {
        const selected = value === m;
        return (
          <ButtonBase
            key={m}
            type="button"
            role="radio"
            aria-checked={selected}
            data-testid={`payment-method-${m}`}
            onClick={() => onChange(m)}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-start",
              gap: 1,
              minHeight: 44,
              px: 1.25,
              py: 0.75,
              borderRadius: "10px",
              border: selected ? `2px solid ${accentColor}` : `1px solid ${border}`,
              bgcolor: selected ? alpha(accentColor, theme.palette.mode === "dark" ? 0.2 : 0.1) : "background.paper",
              color: selected ? accentInk : "text.primary",
              textAlign: "left",
              transition: "border-color 140ms, background-color 140ms",
              "&:hover": {
                borderColor: selected ? accentColor : theme.palette.text.secondary,
              },
            }}
          >
            <Box component="span" sx={{ display: "inline-flex", color: selected ? accentColor : "text.secondary", flexShrink: 0 }}>
              {methodIcon(m)}
            </Box>
            <Typography
              component="span"
              sx={{
                fontSize: "13.5px",
                fontWeight: selected ? 700 : 600,
                lineHeight: 1.35,
                color: "text.primary",
                wordBreak: "break-word",
              }}
            >
              {t(METHOD_LABELS[m])}
            </Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
}
