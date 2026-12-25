import { useState } from "react";
import { Box, Dialog, DialogContent, DialogTitle, IconButton, InputAdornment, TextField, Typography } from "@mui/material";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { BigAction, Icon } from "@/components/ui/pictures";
import { restoreInvoicePayment } from "@/features/activity/api/activityApi";
import { paymentErrorText } from "../lib/paymentErrors";
import { methodIcon, signed, useMethodName } from "./billWindow/BillMoney";
import type { PaymentRow } from "./billWindow/model";

interface Props {
  invoiceId: number;
  payment: PaymentRow | null;
  onClose: () => void;
  onRestored: () => void;
}

/** Bring a cancelled payment back with an administrator's password. */
export function UndoPaymentDialog({ payment, ...props }: Props) {
  // Unmounted when closed, so the password is gone with it.
  return payment ? <UndoWindow payment={payment} {...props} /> : null;
}

// The password lives only in this window's state: never in a query key, a saved mutation, a store or a log.
function UndoWindow({ invoiceId, payment, onClose, onRestored }: Props & { payment: PaymentRow }) {
  const { t } = useTranslation();
  const methodName = useMethodName();
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (busy || !password) return;
    setBusy(true);
    setError("");
    try {
      await restoreInvoicePayment(invoiceId, payment.paymentId as number, password);
      for (const queryKey of [["invoice", invoiceId], ["invoices"], ["invoice-search"], ["customers"], ["customer-invoices"], ["dashboard", "open-invoices"]]) {
        void queryClient.invalidateQueries({ queryKey });
      }
      onRestored();
    } catch (e) {
      setPassword("");
      setError(paymentErrorText(e, t));
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth="xs" fullWidth aria-labelledby="undo-payment-title">
      <DialogTitle id="undo-payment-title" sx={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: 800 }}>
        <Box component="span" sx={{ flex: 1 }}>{t("invoices.pay.undoTitle")}</Box>
        <IconButton aria-label={t("common.close")} onClick={onClose} disabled={busy} sx={{ width: 44, height: 44 }}>
          <Icon name="x" size={20} />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          sx={{ display: "flex", flexDirection: "column", gap: "14px" }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: 800, fontSize: 18, fontVariantNumeric: "tabular-nums" }}>
            <Icon name={methodIcon(payment.method)} size={28} />
            <Box component="span" sx={{ flex: 1 }}>{methodName(payment.method)}</Box>
            <Box component="s" data-testid="undo-amount">{signed(payment.amount)}</Box>
          </Box>
          <TextField
            autoFocus
            fullWidth
            type={shown ? "text" : "password"}
            name="shop-approval"
            label={t("invoices.pay.adminPassword")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={busy}
            slotProps={{
              htmlInput: { autoComplete: "off", "data-lpignore": "true", "data-1p-ignore": "true", "data-form-type": "other" },
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton aria-label={shown ? t("invoices.pay.hidePassword") : t("invoices.pay.showPassword")} aria-pressed={shown} onClick={() => setShown(!shown)} sx={{ width: 44, height: 44 }}>
                      {shown ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
          {error && (
            <Typography role="alert" sx={{ color: "#B91C1C", fontWeight: 700, fontSize: 14 }}>
              {error}
            </Typography>
          )}
          <Box sx={{ display: "flex" }}>
            <BigAction type="submit" label={t("invoices.pay.undo")} disabled={busy || !password} />
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
