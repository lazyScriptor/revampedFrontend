import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { formatCustomerDisplayName, heldDocumentLabelKey, resolveHeldDocument } from "./visual/heldDocument";

/** "Give the ID card back to …?" — asked before a kept document leaves the shop. */
export function GiveBackDocDialog({ invoice, open, onClose, onConfirm }: { invoice: any; open: boolean; onClose: () => void; onConfirm: () => void }) {
  const { t } = useTranslation();
  const doc = t(heldDocumentLabelKey(resolveHeldDocument(invoice).type));
  const customer = formatCustomerDisplayName(invoice?.Customer) || t("invoices.VisualPanel.doc.defaultCustomer");
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, fontSize: "17px" }}>{t("invoices.VisualPanel.doc.giveBackConfirmTitle", { doc, customer })}</DialogTitle>
      <DialogContent>
        <Typography sx={{ fontSize: 14, color: "text.secondary" }}>{t("invoices.VisualPanel.doc.giveBackConfirmBody")}</Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
        <Button onClick={onClose} color="inherit" sx={{ minHeight: 44, fontWeight: 600 }}>
          {t("common.cancel")}
        </Button>
        <Button
          variant="contained"
          disableElevation
          onClick={() => {
            onClose();
            onConfirm();
          }}
          sx={{ minHeight: 44, fontWeight: 700 }}
        >
          {t("invoices.VisualPanel.doc.giveBackConfirmAction")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
