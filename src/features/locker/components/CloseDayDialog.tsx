import { useEffect, useState } from "react";
import { Box, InputBase, Tooltip, Typography } from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { useTranslation } from "react-i18next";

import { useToast } from "@/components/ui/AppToast";
import { useRecordClosing } from "../hooks/useLocker";
import type { LockerCount, LockerStatus } from "../api/locker.api";
import { isZero, money } from "../lib/locker";
import { DrawerArt, PictureFace } from "./art";
import { AfterCount, CountDialog, CountResult, NoteField, PictureAmount, SaveCount } from "./CountParts";
import { cleanAmount, MoneyPad } from "./MoneyPad";

/** Evening: count the drawer once; the pictures show what stays and what goes home. */
export function CloseDayDialog({ open, status, onClose }: { open: boolean; status: LockerStatus; onClose: () => void }) {
  const { t } = useTranslation();
  const { showSuccess } = useToast();
  const closing = useRecordClosing();
  const [text, setText] = useState("");
  const [sentHome, setSentHome] = useState<string | null>(null); // null = use the suggestion
  const [reason, setReason] = useState("");
  const [saved, setSaved] = useState<LockerCount | null>(null); // a blind count, to show if it matched

  useEffect(() => {
    if (!open) return;
    setText("");
    setSentHome(null);
    setReason("");
    setSaved(null);
    closing.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const has = text !== "";
  const counted = Number(text) || 0;
  const expected = status.expected_now ?? 0;
  const diff = Number((counted - expected).toFixed(2));
  const blind = !!status.blind;
  const mismatch = has && !blind && !isZero(diff);
  const suggested = has ? Number(Math.max(0, counted - status.keep).toFixed(2)) : 0;
  const send = sentHome === null ? suggested : Number(sentHome) || 0;
  const missing = has ? Math.max(0, status.keep - counted) : 0;
  const canSave = has && (!mismatch || reason.trim().length > 0) && send <= counted && !closing.isPending;

  const save = () =>
    closing.mutate(
      { counted, sent_home: send, reason: reason.trim() || undefined },
      {
        onSuccess: (res) => {
          showSuccess(t("locker.close.saved", { amount: money(send) }));
          if (blind) setSaved(res.count);
          else onClose();
        },
      },
    );

  if (saved)
    return (
      <CountDialog open={open} onClose={onClose} title={t("locker.close.title")}>
        <AfterCount count={saved} onDone={onClose} />
      </CountDialog>
    );

  return (
    <CountDialog
      open={open}
      onClose={onClose}
      title={t("locker.close.title")}
      expected={
        blind ? null : <Tooltip describeChild title={t("locker.drawerShouldHave")}>
          <Typography component="span" color="text.secondary" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>Rs. {money(expected)}</Typography>
        </Tooltip>
      }
    >
      <MoneyPad value={text} onChange={(v) => { setText(v); setSentHome(null); }} label={t("locker.close.countedLabel")} autoFocus compact />
      {has && !blind && <CountResult difference={diff} />}
      {mismatch && (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, "& > .MuiInputBase-root": { flex: 1 } }}>
          <NoteField value={reason} onChange={setReason} label={t("locker.close.reasonLabel")} required />
          <Tooltip title={t("locker.close.checkFirst")} enterTouchDelay={0} leaveTouchDelay={6000}>
            <InfoOutlinedIcon aria-label={t("locker.close.checkFirst")} sx={{ color: "text.secondary", width: 28, height: 28 }} />
          </Tooltip>
        </Box>
      )}
      {has && missing > 0 && (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
          <PictureFace picture="home" size={40} />
          {t("locker.close.topUp", { amount: money(missing) })}
        </Box>
      )}
      {has && missing === 0 && (
        <Box sx={{ display: "flex", gap: 1 }}>
          <PictureAmount picture={<DrawerArt size={38} />} label={t("locker.close.stays")} amount={counted - send} />
          <Box sx={{ flex: 1, minWidth: 0, bgcolor: "success.light", color: "success.dark", borderRadius: "12px", p: 1.25, display: "flex", alignItems: "center", gap: 1.25 }}>
            <PictureFace picture="home" size={38} />
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: "0.82rem", fontWeight: 700, lineHeight: 1.25 }}>{t("locker.close.goesHome")}</Typography>
              <InputBase
                value={sentHome ?? String(suggested)}
                onChange={(e) => setSentHome(cleanAmount(e.target.value))}
                error={send > counted}
                slotProps={{ input: { "aria-label": t("locker.close.sendHomeLabel"), inputMode: "decimal" } }}
                sx={{ color: send > counted ? "error.main" : "inherit", "& input": { p: 0, height: 26, fontWeight: 800, fontSize: "1.2rem", fontVariantNumeric: "tabular-nums", borderBottom: "2px dashed", borderColor: "currentColor" } }}
              />
            </Box>
          </Box>
        </Box>
      )}
      {closing.isError && <Typography role="alert" color="error" sx={{ fontWeight: 700 }}>{(closing.error as any)?.message || t("locker.errors.saveFailed")}</Typography>}
      <SaveCount ask={blind} amount={counted} word={t("locker.close.save")} disabled={!canSave} onSave={save} />
    </CountDialog>
  );
}
