import { Dialog, DialogActions, DialogContent, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { BigAction, DialogHead, dialogFoot, dialogPaper, Icon, NoButton } from "@/components/ui/pictures";
import { DOC_ICONS } from "./billWindow/BillMoney";
import { formatCustomerDisplayName, heldDocumentLabelKey, resolveHeldDocument } from "./visual/heldDocument";

/** "Give the ID card back to …?" — asked before a kept document leaves the shop. */
export function GiveBackDocDialog({ invoice, open, onClose, onConfirm }: { invoice: any; open: boolean; onClose: () => void; onConfirm: () => void }) {
  const { t } = useTranslation();
  const type = resolveHeldDocument(invoice).type;
  const doc = t(heldDocumentLabelKey(type));
  const customer = formatCustomerDisplayName(invoice?.Customer) || t("invoices.VisualPanel.doc.defaultCustomer");
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth aria-labelledby="give-back-doc-title" slotProps={{ paper: dialogPaper }}>
      <DialogHead id="give-back-doc-title" picture={<Icon name={type ? DOC_ICONS[type] : "nic"} size={30} />} title={t("invoices.VisualPanel.doc.giveBackConfirmTitle", { doc, customer })} />
      <DialogContent>
        <Typography sx={{ fontSize: 14, color: "text.secondary" }}>{t("invoices.VisualPanel.doc.giveBackConfirmBody")}</Typography>
      </DialogContent>
      <DialogActions sx={dialogFoot}>
        <NoButton onClick={onClose}>{t("invoices.pay.no")}</NoButton>
        <BigAction
          label={t("invoices.VisualPanel.doc.giveBackConfirmAction")}
          onClick={() => {
            onClose();
            onConfirm();
          }}
          sx={{ fontSize: 17, whiteSpace: "normal" }}
        />
      </DialogActions>
    </Dialog>
  );
}
