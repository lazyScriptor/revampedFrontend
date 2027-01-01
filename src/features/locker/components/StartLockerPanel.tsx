import { useMemo, useState } from "react";
import { Box, Button, ButtonBase, CircularProgress, InputBase, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

import { useToast } from "@/components/ui/AppToast";
import { formatDisplayDate } from "@/lib/dates";
import { useSetFloat, useStartLocker, useStartPreview } from "../hooks/useLocker";
import { money } from "../lib/locker";
import { DrawerArt, PictureFace } from "./art";
import { CountResult, NoteField, PictureAmount } from "./CountParts";
import { cleanAmount, MoneyPad } from "./MoneyPad";

const card = { bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: "16px" } as const;
const nums = { fontVariantNumeric: "tabular-nums" } as const;

/**
 * One-time start: set the float, tap advances that already went home (the picture changes from the
 * drawer to a house), count once.
 */
export function StartLockerPanel() {
  const { t } = useTranslation();
  const { showSuccess } = useToast();
  const { data, isLoading } = useStartPreview(true);
  const start = useStartLocker();
  const setFloat = useSetFloat();
  const [atHome, setAtHome] = useState<number[]>([]);
  const [text, setText] = useState("");
  const [floatDraft, setFloatDraft] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const float = data?.float ?? 0;
  const held = useMemo(() => data?.held ?? [], [data]);
  const keep = useMemo(() => Number((float + held.filter((h) => !atHome.includes(h.invoice_id)).reduce((s, h) => s + h.held, 0)).toFixed(2)), [float, held, atHome]);
  const has = text !== "";
  const counted = Number(text) || 0;
  const short = has && counted < keep;
  const extra = has ? Number(Math.max(0, counted - keep).toFixed(2)) : 0;
  const floatDirty = floatDraft !== null && floatDraft !== "" && Number(floatDraft) !== float;

  if (isLoading || !data) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  const toggle = (id: number) => setAtHome((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const save = () =>
    start.mutate({ counted, at_home_invoice_ids: atHome, sent_home: extra, reason: note.trim() || undefined }, { onSuccess: () => showSuccess(t("locker.start.started")) });

  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 360px" }, gap: 1.5, alignItems: "start" }}>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
        <Box sx={{ ...card, p: 1.75, display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
          <DrawerArt size={42} />
          <Typography sx={{ flex: 1, minWidth: 150, fontWeight: 800 }}>{t("locker.start.step1")}</Typography>
          <InputBase
            value={floatDraft ?? String(float)}
            onChange={(e) => setFloatDraft(cleanAmount(e.target.value))}
            slotProps={{ input: { "aria-label": t("locker.float"), inputMode: "decimal" } }}
            sx={{ width: 120, height: 48, px: 1.5, border: "1px solid", borderColor: "border.strong", borderRadius: "10px", fontWeight: 800, fontSize: "1.1rem", "& input": { textAlign: "right", ...nums } }}
          />
          {floatDirty && (
            <Button variant="contained" disableElevation disabled={setFloat.isPending} onClick={() => setFloat.mutate(Number(floatDraft), { onSuccess: () => setFloatDraft(null) })} sx={{ height: 48 }}>
              {t("common.save")}
            </Button>
          )}
        </Box>

        <Box sx={{ ...card, overflow: "hidden" }}>
          <Typography sx={{ px: 1.75, py: 1.5, fontWeight: 800 }}>{t(held.length ? "locker.start.step2" : "locker.start.noAdvances")}</Typography>
          {held.map((h) => {
            const home = atHome.includes(h.invoice_id);
            return (
              <ButtonBase
                key={h.invoice_id}
                role="checkbox"
                aria-checked={home}
                aria-label={t("locker.start.atHomeFor", { id: h.invoice_id })}
                onClick={() => toggle(h.invoice_id)}
                sx={{ width: "100%", textAlign: "left", display: "flex", alignItems: "center", gap: 1.25, px: 1.75, py: 1, borderTop: "1px solid", borderColor: "divider", bgcolor: home ? "surface.muted" : "transparent" }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography noWrap sx={{ fontWeight: 700 }}>{h.customer_name || `INV-${h.invoice_id}`}</Typography>
                  <Typography variant="caption" color="text.secondary" sx={nums}>{formatDisplayDate(h.issued_date)} · INV-{h.invoice_id}</Typography>
                </Box>
                <Typography sx={{ fontWeight: 800, color: home ? "text.disabled" : "text.primary", ...nums }}>{money(h.held)}</Typography>
                <Box sx={{ width: 92, display: "flex", flexDirection: "column", alignItems: "center", gap: 0.25 }}>
                  {home ? <PictureFace picture="home" size={36} /> : <DrawerArt size={36} />}
                  <Typography component="span" sx={{ fontSize: "0.72rem", fontWeight: 700, color: "text.secondary", lineHeight: 1.2, textAlign: "center" }}>{t(home ? "locker.start.atHome" : "locker.start.inDrawer")}</Typography>
                </Box>
              </ButtonBase>
            );
          })}
        </Box>
      </Box>

      <Box sx={{ ...card, p: 1.75, display: "flex", flexDirection: "column", gap: 1.25 }}>
        <PictureAmount picture={<DrawerArt size={42} />} label={t("locker.start.shouldHold")} amount={keep} />
        <MoneyPad value={text} onChange={setText} label={t("locker.start.countedLabel")} />
        {has && (short || extra === 0) && <CountResult difference={Number(Math.min(0, counted - keep).toFixed(2))} />}
        {short && <NoteField value={note} onChange={setNote} label={t("locker.start.noteLabel")} required />}
        {extra > 0 && <PictureAmount picture={<PictureFace picture="home" />} label={t("locker.close.goesHome")} amount={extra} tone="success.dark" />}
        {start.isError && <Typography role="alert" color="error" sx={{ fontWeight: 700 }}>{(start.error as any)?.message || t("locker.errors.saveFailed")}</Typography>}
        <Button variant="contained" disableElevation onClick={save} disabled={!has || (short && !note.trim()) || floatDirty || start.isPending} sx={{ height: 60, borderRadius: "12px", fontWeight: 800, fontSize: "1.1rem" }}>
          {t("locker.start.button")}
        </Button>
      </Box>
    </Box>
  );
}
