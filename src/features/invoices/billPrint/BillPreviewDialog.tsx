import { Box, Dialog, DialogActions } from "@mui/material";
import { useTranslation } from "react-i18next";
import { BigAction, DialogHead, dialogFoot, dialogPaper, Icon } from "@/components/ui/pictures";
import { onPaper } from "@/features/season/LookArea";
import { InvoiceReceipt } from "../components/InvoiceReceipt";
import { useBillPrintData } from "./settings";
import { useBillPrint } from "./useBillPrint";

/** The bill on the screen, just as it will come out of the printer. Nothing prints until Print is pressed. */
export const BillPreviewDialog = onPaper(function BillPreviewDialog({ invoice, onClose }: { invoice: any; onClose: () => void }) {
  const { t } = useTranslation();
  const { print } = useBillPrintData();
  const printing = useBillPrint(invoice?.invoice_id);
  const sheet = print.paper === "a4";
  return (
    <Dialog open onClose={onClose} maxWidth={sheet ? "md" : "xs"} fullWidth aria-labelledby="bill-preview-title" slotProps={{ paper: dialogPaper }}>
      <DialogHead
        id="bill-preview-title"
        picture={<Icon name="list" size={28} />}
        title={`${t("invoices.billPrint.preview")} · INV-${invoice?.invoice_id}`}
        closeLabel={t("common.close")}
        onClose={onClose}
      />
      <Box data-testid="bill-preview" sx={{ overflow: "auto", bgcolor: "surface.muted", p: "14px", "& > div": { flexShrink: 0, ...(sheet && { zoom: { xs: 0.42, md: 1 } }) } }}>
        <InvoiceReceipt invoice={invoice} isPreview />
      </Box>
      <DialogActions sx={dialogFoot}>
        <BigAction
          icons={[<Icon key="p" name={printing.icon} size={28} />]}
          label={printing.label}
          disabled={printing.busy}
          onClick={() => {
            printing.print({ invoice });
            onClose();
          }}
        />
      </DialogActions>
    </Dialog>
  );
});
