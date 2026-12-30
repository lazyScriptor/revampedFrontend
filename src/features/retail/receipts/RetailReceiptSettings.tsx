// The shop's retail receipt choices, on the Settings → Bill page. Only shown
// when the shop has retail and the user may change settings (the server needs config:manage).
import { useEffect, useState } from "react";
import { Alert, Box, Button, FormControlLabel, Switch, TextField, Tooltip } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/useAuthStore";
import { errorMessage } from "../api/http";
import { useRetailEnabled } from "../useRetailEnabled";
import { useReceiptSettings, useSaveReceiptSettings } from "./useReceiptSettings";

const FOOTER_MAX = 300;

export function RetailReceiptSettings() {
  const { t } = useTranslation();
  const retailEnabled = useRetailEnabled();
  const canEdit = useAuthStore((s) => s.hasPermission("config:manage"));
  const saved = useReceiptSettings();
  const save = useSaveReceiptSettings();
  const [form, setForm] = useState(saved);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => setForm(saved), [saved.shortSaleReceipt, saved.saleFooter, saved.showItemsSoldOnRentalReceipt, saved.showCashier, saved.returnSlipFooter]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!retailEnabled || !canEdit) return null;

  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== saved[k]);
  const onSave = () => {
    setStatus(null);
    save.mutate(form, {
      onSuccess: () => setStatus({ ok: true, text: t("retail.receipts.saved") }),
      onError: (err) => setStatus({ ok: false, text: errorMessage(err, t("retail.receipts.saveFailed")) }),
    });
  };

  const toggle = (key: "shortSaleReceipt" | "showItemsSoldOnRentalReceipt" | "showCashier", label: string, hint = "") => (
    <Tooltip describeChild title={hint} placement="top-start">
      <FormControlLabel
        labelPlacement="start"
        control={<Switch checked={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.checked }))} />}
        label={label}
        sx={{ m: 0, minHeight: 52, justifyContent: "space-between", "& .MuiFormControlLabel-label": { fontSize: 16, fontWeight: 700 } }}
      />
    </Tooltip>
  );

  const footer = (key: "saleFooter" | "returnSlipFooter", label: string) => (
    <TextField
      size="small"
      fullWidth
      multiline
      minRows={2}
      label={label}
      value={form[key]}
      onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value.slice(0, FOOTER_MAX) }))}
      helperText={`${form[key].length}/${FOOTER_MAX} · ${t("retail.receipts.footerHint")}`}
      slotProps={{ htmlInput: { maxLength: FOOTER_MAX, "aria-label": label }, formHelperText: { sx: { fontVariantNumeric: "tabular-nums" } } }}
    />
  );

  return (
    <Box data-testid="retail-receipt-settings" sx={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      {toggle("shortSaleReceipt", t("retail.receipts.shortSale"), t("retail.receipts.shortSaleHint"))}
      {toggle("showItemsSoldOnRentalReceipt", t("retail.receipts.showItemsSold"))}
      {toggle("showCashier", t("retail.receipts.showCashier"))}
      {footer("saleFooter", t("retail.receipts.saleFooter"))}
      {footer("returnSlipFooter", t("retail.receipts.returnSlipFooter"))}
      {(dirty || save.isPending) && (
        <Button variant="contained" disableElevation disabled={save.isPending} onClick={onSave} sx={{ minHeight: 52, borderRadius: "12px", fontWeight: 800, fontSize: 16, textTransform: "none" }}>
          {t("common.save")}
        </Button>
      )}
      {status && (
        <Alert severity={status.ok ? "success" : "error"} sx={{ py: 0 }}>
          {status.text}
        </Alert>
      )}
    </Box>
  );
}
