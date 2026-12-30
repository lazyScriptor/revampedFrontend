import { useState } from "react";
import { Dialog, DialogActions, DialogContent, TextField } from "@mui/material";
import { useTranslation } from "react-i18next";
import { BigAction, DialogHead, dialogFoot, dialogPaper, Icon } from "@/components/ui/pictures";

const MAX = 200;

/** A few words for one print only, such as the gate to deliver to. */
export function PrintNoteDialog({ onClose, onPrint }: { onClose: () => void; onPrint: (note: string) => void }) {
  const { t } = useTranslation();
  const [note, setNote] = useState("");
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth aria-labelledby="print-note-title" slotProps={{ paper: dialogPaper }}>
      <DialogHead id="print-note-title" picture={<Icon name="print" size={28} />} title={t("invoices.billPrint.withNote")} closeLabel={t("common.close")} onClose={onClose} />
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          multiline
          minRows={3}
          value={note}
          placeholder={t("invoices.billPrint.noteExample")}
          onChange={(e) => setNote(e.target.value)}
          slotProps={{ htmlInput: { maxLength: MAX, "aria-label": t("invoices.billPrint.note") } }}
          sx={{ mt: 1 }}
        />
      </DialogContent>
      <DialogActions sx={dialogFoot}>
        <BigAction icons={[<Icon key="p" name="print" size={28} />]} label={t("invoices.billWindow.printBill")} disabled={!note.trim()} onClick={() => onPrint(note.trim())} />
      </DialogActions>
    </Dialog>
  );
}
