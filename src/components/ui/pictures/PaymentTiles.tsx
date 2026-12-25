import { Box, ButtonBase } from "@mui/material";
import { useTranslation } from "react-i18next";
import { PAYMENT_METHODS, type PaymentMethod } from "@/features/invoices/lib/paymentMethods";
import { Icon, type IconName } from "./Icon";

export const METHOD_ICONS: Record<PaymentMethod, IconName> = { Cash: "cash", Card: "card", Transfer: "bank", Cheque: "cheque" };

/** The four ways money moves, as pictures with a word each. */
export function PaymentTiles({ value, onChange, label, disabled }: { value: string; onChange: (m: PaymentMethod) => void; label?: string; disabled?: boolean }) {
  const { t } = useTranslation();
  const words: Record<PaymentMethod, string> = {
    Cash: t("pictures.cash"),
    Card: t("pictures.card"),
    Transfer: t("pictures.bank"),
    Cheque: t("pictures.cheque"),
  };
  return (
    <Box role="group" aria-label={label} sx={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "7px" }}>
      {PAYMENT_METHODS.map((m) => (
        <ButtonBase
          key={m}
          disabled={disabled}
          focusRipple
          aria-pressed={value === m}
          onClick={() => onChange(m)}
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: "3px",
            minHeight: 54,
            px: "3px",
            py: "6px",
            borderRadius: "11px",
            bgcolor: value === m ? "secondary.main" : "surface.muted",
            color: value === m ? "secondary.contrastText" : "text.primary",
            fontWeight: 700,
            fontSize: 13,
            lineHeight: 1.2,
            textAlign: "center",
            "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: "2px" },
            "&.Mui-disabled": { opacity: 0.45 },
          }}
        >
          <Icon name={METHOD_ICONS[m]} size={25} />
          {words[m]}
        </ButtonBase>
      ))}
    </Box>
  );
}
