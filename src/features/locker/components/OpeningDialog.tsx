import { useEffect, useState } from "react";
import { Box, Button, Link, Typography } from "@mui/material";
import ScheduleIcon from "@mui/icons-material/Schedule";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import { useTranslation } from "react-i18next";

import { formatDateTime } from "@/lib/dates";
import { useAuthStore } from "@/stores/useAuthStore";
import { buildWaLink, openWhatsApp } from "@/features/whatsapp/lib/whatsapp";
import { useRecordOpening } from "../hooks/useLocker";
import type { LockerCount, LockerStatus } from "../api/locker.api";
import { isZero, money, toNum } from "../lib/locker";
import { CountDialog, CountResult, NoteField } from "./CountParts";
import { MoneyPad } from "./MoneyPad";

interface Props {
  open: boolean;
  status: LockerStatus;
  onClose: () => void;
  /** Shown by the hourly reminder: closes and asks again in an hour. */
  onLater?: () => void;
}

/** Morning count: how much cash is in the locker. Then one tap tells the owner on WhatsApp. */
export function OpeningDialog({ open, status, onClose, onLater }: Props) {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const opening = useRecordOpening();
  const [text, setText] = useState("");
  const amount: number | "" = text === "" ? "" : Number(text) || 0;
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState<{ count: LockerCount; owner_whatsapp: string | null } | null>(null);
  const [blockedLink, setBlockedLink] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setText("");
    setNote("");
    setSaved(null);
    setBlockedLink(null);
    opening.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const expected = status.expected_now;
  const diff = amount === "" || expected === null ? 0 : Number((amount - expected).toFixed(2));
  const dayWords = { today: t("time.today"), yesterday: t("time.yesterday") };

  const save = () => {
    if (amount === "") return;
    opening.mutate({ amount, reason: note.trim() || undefined }, { onSuccess: (res) => setSaved(res) });
  };

  const whatsappText = (count: LockerCount) => {
    const d = toNum(count.difference);
    const name = [user?.first_name, (user as any)?.last_name].filter(Boolean).join(" ") || user?.username || "";
    return [
      t("locker.whatsapp.opened", { amount: money(count.counted_amount), time: formatDateTime(count.counted_at, dayWords) }),
      count.expected_amount === null
        ? ""
        : isZero(d)
          ? t("locker.whatsapp.matches", { expected: money(count.expected_amount) })
          : t(d < 0 ? "locker.whatsapp.short" : "locker.whatsapp.over", { expected: money(count.expected_amount), diff: money(Math.abs(d)) }),
      count.reason ? t("locker.whatsapp.note", { note: count.reason }) : "",
      name ? `— ${name}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  };

  const sendToOwner = () => {
    if (!saved) return;
    const link = buildWaLink(saved.owner_whatsapp || "", whatsappText(saved.count));
    if (!openWhatsApp(link)) setBlockedLink(link);
  };

  return (
    <CountDialog
      open={open}
      onClose={saved || !onLater ? onClose : undefined}
      title={t("locker.opening.title")}
      expected={
        !saved && expected !== null ? (
          <Typography component="span" color="text.secondary" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
            {t("locker.opening.lastNight", { amount: money(expected) })}
          </Typography>
        ) : null
      }
    >
      {!saved ? (
        <>
          <MoneyPad value={text} onChange={setText} label={t("locker.opening.amountLabel")} autoFocus compact />
          {amount !== "" && expected !== null && <CountResult difference={diff} />}
          {amount !== "" && expected !== null && !isZero(diff) && <NoteField value={note} onChange={setNote} label={t("locker.opening.noteLabel")} />}
          {opening.isError && <Typography role="alert" color="error" sx={{ fontWeight: 700 }}>{(opening.error as any)?.message || t("locker.errors.saveFailed")}</Typography>}
          <Button variant="contained" disableElevation onClick={save} disabled={amount === "" || opening.isPending} sx={{ height: 60, borderRadius: "12px", fontWeight: 800, fontSize: "1.15rem" }}>
            {t("common.save")}
          </Button>
          {onLater && (
            <Button color="inherit" startIcon={<ScheduleIcon />} onClick={onLater} sx={{ height: 48, borderRadius: "12px", fontWeight: 700 }}>
              {t("locker.opening.later")}
            </Button>
          )}
        </>
      ) : (
        <>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1, minHeight: 64, borderRadius: "12px", bgcolor: "success.light", color: "success.dark" }}>
            <CheckCircleOutlinedIcon />
            <Typography sx={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{t("locker.opening.saved", { amount: money(saved.count.counted_amount) })}</Typography>
          </Box>
          {blockedLink && (
            <Link href={blockedLink} target="_blank" rel="noopener noreferrer">
              {t("locker.opening.openWhatsAppLink")}
            </Link>
          )}
          <Button variant="contained" disableElevation startIcon={<WhatsAppIcon />} onClick={sendToOwner} sx={{ height: 56, borderRadius: "12px", fontWeight: 800, bgcolor: "#25D366", color: "#062b12", "&:hover": { bgcolor: "#1fb457" } }}>
            {t("locker.opening.sendToOwner")}
          </Button>
        </>
      )}
    </CountDialog>
  );
}
