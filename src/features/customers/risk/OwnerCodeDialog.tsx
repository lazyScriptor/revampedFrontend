import { useState } from "react";
import { Box, Button, Dialog, DialogContent, TextField, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { DialogHead, Icon, dialogPaper } from "@/components/ui/pictures";
import { PickTile } from "@/features/invoices/components/newBill/shared";
import { RiskCard } from "./RiskCard";
import type { NewBillRisk } from "./risk.api";

export interface RiskApproval {
  approver_user_id: number;
  code: string;
}

/** A late customer: the owner types their code to give the bill anyway. Render it only while open. */
export function OwnerCodeDialog({ data, error, onClose, onCode }: { data: NewBillRisk; error?: string | null; onClose: () => void; onCode: (approval: RiskApproval) => void }) {
  const { t } = useTranslation();
  const [who, setWho] = useState<number | null>(data.approvers.length === 1 ? data.approvers[0].user_id : null);
  const [code, setCode] = useState("");
  const ready = who !== null && /^\d{4,6}$/.test(code);
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth aria-labelledby="owner-code-title" slotProps={{ paper: { sx: dialogPaper } }}>
      <DialogHead id="owner-code-title" picture={<Icon name="broke" size={28} />} title={t("risk.codeTitle")} closeLabel={t("common.close")} onClose={onClose} />
      <DialogContent dividers>
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            if (ready) onCode({ approver_user_id: who!, code });
          }}
          sx={{ display: "flex", flexDirection: "column", gap: "14px" }}
        >
          {data.risk && <RiskCard risk={data.risk} />}
          {data.approvers.length === 0 ? (
            <Typography data-testid="no-code" sx={{ fontWeight: 700 }}>{t("risk.noCode")}</Typography>
          ) : (
            <>
              <Typography sx={{ fontWeight: 800, fontSize: 16 }}>{t("risk.codeAsk")}</Typography>
              {data.approvers.length > 1 && (
                <Box role="group" aria-label={t("risk.whose")} sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  {data.approvers.map((a) => (
                    <PickTile key={a.user_id} pressed={who === a.user_id} onClick={() => setWho(a.user_id)}>{a.display_name}</PickTile>
                  ))}
                </Box>
              )}
              <TextField
                autoFocus
                type="password"
                label={t("risk.codeTitle")}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                error={Boolean(error) && !code}
                helperText={code ? undefined : error}
                autoComplete="one-time-code"
                slotProps={{ htmlInput: { inputMode: "numeric", maxLength: 6, "data-testid": "owner-code", style: { fontSize: 26, letterSpacing: 8, fontVariantNumeric: "tabular-nums" } } }}
              />
              <Button type="submit" variant="contained" disableElevation disabled={!ready} sx={{ minHeight: 54, borderRadius: "12px", fontSize: 17, fontWeight: 800 }}>
                {t("risk.allow")}
              </Button>
            </>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
