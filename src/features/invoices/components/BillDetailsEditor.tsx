// Shop phone / address / email printed at the top of every bill (PUT /config/bill, one per shop).
import { useEffect, useState } from "react";
import { Alert, Box, Button, TextField } from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/useAuthStore";
import { BILL_PRINT_KEY, useBillPrintData, type BillContact, type BillPrintData } from "../billPrint/settings";

export function BillDetailsEditor() {
  const { t } = useTranslation();
  const client = useQueryClient();
  const canEdit = useAuthStore((s) => s.hasPermission("config:manage"));
  const { bill: saved, print } = useBillPrintData();

  const [form, setForm] = useState<BillContact>(saved);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Follow the saved details when they change (another computer, or the first answer from the server).
  useEffect(() => setForm({ phone: saved.phone, address: saved.address, email: saved.email }), [saved.phone, saved.address, saved.email]);

  if (!canEdit) return null;

  const dirty = form.phone !== saved.phone || form.address !== saved.address || form.email !== saved.email;

  const save = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const res: any = await api.put("/config/bill", form);
      const bill: BillContact = res?.data?.bill || form;
      client.setQueryData<BillPrintData>(BILL_PRINT_KEY, (d) => ({ print: d?.print ?? print, bill }));
      setStatus({ ok: true, text: t("invoices.BillDetails.saved") });
    } catch (err: any) {
      setStatus({ ok: false, text: err?.response?.data?.message || err?.message || t("invoices.BillDetails.saveFailed") });
    } finally {
      setSaving(false);
    }
  };

  const field = (key: keyof BillContact, label: string, extra: Record<string, unknown> = {}) => (
    <TextField
      size="small"
      fullWidth
      label={label}
      value={form[key]}
      onChange={(e) => {
        setStatus(null);
        setForm((f) => ({ ...f, [key]: e.target.value }));
      }}
      {...extra}
    />
  );

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      {field("phone", t("invoices.BillDetails.phone"), { slotProps: { htmlInput: { inputMode: "tel", style: { fontVariantNumeric: "tabular-nums" } } } })}
      {field("address", t("invoices.BillDetails.address"))}
      {field("email", t("invoices.BillDetails.email"), { type: "email" })}
      {(dirty || saving) && (
        <Button variant="contained" disableElevation disabled={saving} onClick={save} sx={{ minHeight: 52, borderRadius: "12px", textTransform: "none", fontWeight: 800, fontSize: 16 }}>
          {saving ? t("invoices.BillDetails.saving") : t("invoices.BillDetails.save")}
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
