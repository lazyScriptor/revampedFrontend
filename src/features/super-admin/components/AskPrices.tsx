// The kinds of question a shop can choose, and what each costs. A question already sent keeps its price.
import { useEffect, useState } from "react";
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

import { kindName } from "@/features/ask/kinds";
import { usePrices, useSavePrices, type PriceKind } from "../hooks/useAskConsole";
import { consoleDialog, consoleInput, mainButton, quietButton } from "./consoleInput";

const BUILT_IN = ["how_to", "check", "report", "job", "fault"];

export function AskPrices({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const { data } = usePrices(open);
  const save = useSavePrices();
  const [rows, setRows] = useState<(Omit<PriceKind, "cost"> & { cost: string })[]>([]);
  useEffect(() => {
    if (open && data) setRows(data.kinds.map((k) => ({ ...k, cost: String(k.cost) })));
  }, [open, data]);

  const set = (i: number, patch: Partial<(typeof rows)[number]>) => setRows((all) => all.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const valid = rows.length > 0 && rows.every((r) => /^\d{1,5}$/.test(r.cost) && (BUILT_IN.includes(r.id) || (r.name_en.trim() && r.name_si.trim())));

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth slotProps={{ paper: { sx: consoleDialog } }}>
      <DialogTitle sx={{ fontWeight: 800 }}>{t("superAdmin.ask.prices")}</DialogTitle>
      <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
        <Typography sx={{ color: "#94a3b8", fontSize: "0.8rem" }}>{t("superAdmin.ask.pricesHint")}</Typography>
        {rows.map((r, i) => (
          <Box key={r.id} sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "auto 1fr 1fr 110px" }, gap: 1, alignItems: "center" }}>
            <Checkbox checked={r.active} onChange={(e) => set(i, { active: e.target.checked })} sx={{ color: "#475569", "&.Mui-checked": { color: "#f59e0b" } }} slotProps={{ input: { "aria-label": t("superAdmin.ask.kindOn") } }} />
            <TextField size="small" value={r.name_en} placeholder={BUILT_IN.includes(r.id) ? kindName(t, "en", r.id) : t("superAdmin.ask.nameEn")} onChange={(e) => set(i, { name_en: e.target.value })} slotProps={{ htmlInput: { maxLength: 60, "aria-label": t("superAdmin.ask.nameEn") } }} sx={consoleInput} />
            <TextField size="small" value={r.name_si} placeholder={BUILT_IN.includes(r.id) && i18n.language.startsWith("si") ? kindName(t, i18n.language, r.id) : t("superAdmin.ask.nameSi")} onChange={(e) => set(i, { name_si: e.target.value })} slotProps={{ htmlInput: { maxLength: 60, "aria-label": t("superAdmin.ask.nameSi") } }} sx={consoleInput} />
            <TextField size="small" value={r.cost} onChange={(e) => set(i, { cost: e.target.value.trim() })} slotProps={{ htmlInput: { inputMode: "numeric", "aria-label": `${t("superAdmin.ask.price")} ${kindName(t, i18n.language, r.id, r.name_en, r.name_si)}` } }} sx={consoleInput} />
          </Box>
        ))}
        <Button disabled={rows.length >= 12} onClick={() => setRows((all) => [...all, { id: `kind_${Date.now()}`, name_en: "", name_si: "", cost: "50", active: true }])} sx={{ ...quietButton, alignSelf: "flex-start" }}>
          {t("superAdmin.ask.addKind")}
        </Button>
        {save.isError && <Alert severity="error">{(save.error as Error)?.message}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} sx={quietButton}>{t("common.cancel")}</Button>
        <Button disabled={!data || !valid || save.isPending} onClick={() => save.mutate({ version: data!.version, kinds: rows.map((r) => ({ ...r, cost: Number(r.cost) })) }, { onSuccess: onClose })} sx={mainButton}>
          {t("superAdmin.plans.save")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
