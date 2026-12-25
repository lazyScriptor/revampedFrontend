import { useEffect, useState } from "react";
import { Alert, Box, ButtonBase, Dialog, DialogActions, DialogContent, TextField, Typography } from "@mui/material";
import { BigAction, DialogHead, dialogFoot, dialogPaper, NoButton } from "@/components/ui/pictures";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import { useTranslation } from "react-i18next";
import { tk } from "@/i18n/marker";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToast } from "@/components/ui/AppToast";
import { INVOICE_DELETE_REASONS, InvoiceDeleteReason, useDeleteInvoice } from "../hooks/useInvoiceDeletionHooks";

const REASON_LABEL: Record<InvoiceDeleteReason, string> = {
  "Created by mistake": tk("invoices.delete.reasonMistake"),
  "Customer cancelled": tk("invoices.delete.reasonCancelled"),
  "Duplicate invoice": tk("invoices.delete.reasonDuplicate"),
  "Wrong customer or items": tk("invoices.delete.reasonWrong"),
  "Test entry": tk("invoices.delete.reasonTest"),
  Other: tk("invoices.delete.reasonOther"),
};

interface Props {
  open: boolean;
  onClose: () => void;
  invoice: any | null;
  onDeleted?: () => void;
}

export function DeleteInvoiceDialog({ open, onClose, invoice, onDeleted }: Props) {
  const { t } = useTranslation();
  const toast = useToast();
  const canDeleteAny = useAuthStore((s) => s.hasPermission)("invoice:delete:any");
  const mutation = useDeleteInvoice();
  const [reason, setReason] = useState<InvoiceDeleteReason | "">("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setReason("");
      setNote("");
    }
  }, [open]);

  const payments: any[] = invoice?.Payments || [];
  const paidTotal = payments.reduce((s, p) => s + Number(p.payment_amount || 0), 0);
  const hasMoney = payments.length > 0 || Number(invoice?.advance_paid || 0) > 0;
  const blocked = hasMoney && !canDeleteAny;
  const hasGoods =
    invoice?.bill_kind === "sale" ||
    invoice?.bill_kind === "mixed" ||
    Number(invoice?.sale_total || 0) > 0 ||
    (invoice?.SaleLines || invoice?.sale_lines || []).length > 0;
  const needsNote = reason === "Other";
  const canSubmit = !!reason && (!needsNote || note.trim().length >= 3) && !blocked && !mutation.isPending;

  const submit = () => {
    if (!invoice || !reason) return;
    mutation.mutate(
      { id: invoice.invoice_id, reason, note: note.trim() || undefined },
      {
        onSuccess: () => {
          toast.showSuccess(t("invoices.delete.done", { id: invoice.invoice_id }));
          onClose();
          onDeleted?.();
        },
        onError: (e: any) => toast.showError(e?.message || t("invoices.delete.failed")),
      },
    );
  };

  return (
    <Dialog open={open} onClose={mutation.isPending ? undefined : onClose} maxWidth="xs" fullWidth aria-labelledby="delete-bill-title" slotProps={{ paper: dialogPaper }}>
      <DialogHead id="delete-bill-title" picture={<DeleteOutlinedIcon color="error" />} title={t("invoices.delete.title", { id: invoice?.invoice_id })} />
      <DialogContent dividers>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {blocked ? (
            <Alert severity="warning">{t("invoices.delete.blockedHasMoney")}</Alert>
          ) : (
            <Alert severity="info" sx={{ "& li": { mb: 0.25 } }}>
              <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.5 }}>
                {t("invoices.delete.whatHappens")}
              </Typography>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                <li>{t("invoices.delete.effectStock")}</li>
                {hasGoods && <li data-testid="delete-goods-effect">{t("invoices.delete.effectGoodsBack")}</li>}
                {hasMoney && (
                  <li>{t("invoices.delete.effectMoney", { amount: paidTotal.toLocaleString() })}</li>
                )}
                <li>{t("invoices.delete.effectRestore")}</li>
                {!canDeleteAny && <li>{t("invoices.delete.effectFlag")}</li>}
              </ul>
            </Alert>
          )}

          <Box role="radiogroup" aria-label={t("invoices.delete.reason")} sx={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {INVOICE_DELETE_REASONS.map((r) => (
              <ButtonBase
                key={r}
                focusRipple
                role="radio"
                aria-checked={reason === r}
                disabled={blocked}
                onClick={() => setReason(r)}
                sx={{ minHeight: 44, px: "14px", borderRadius: "12px", border: "2px solid", borderColor: reason === r ? "primary.main" : "divider", bgcolor: reason === r ? "surface.muted" : "transparent", fontWeight: 800, fontSize: 14, "&.Mui-disabled": { opacity: 0.4 }, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" } }}
              >
                {t(REASON_LABEL[r])}
              </ButtonBase>
            ))}
          </Box>

          <TextField
            fullWidth
            size="small"
            multiline
            minRows={2}
            label={needsNote ? t("invoices.delete.noteRequired") : t("invoices.delete.noteOptional")}
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 500))}
            disabled={blocked}
            error={needsNote && note.trim().length > 0 && note.trim().length < 3}
          />
        </Box>
      </DialogContent>
      <DialogActions sx={dialogFoot}>
        <NoButton onClick={onClose} disabled={mutation.isPending}>
          {t("invoices.pay.no")}
        </NoButton>
        <BigAction tone="out" label={mutation.isPending ? t("invoices.delete.deleting") : t("invoices.delete.confirm")} disabled={!canSubmit} onClick={submit} sx={{ fontSize: 17, whiteSpace: "normal" }} />
      </DialogActions>
    </Dialog>
  );
}
