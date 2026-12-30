import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Box, ButtonBase, CircularProgress, IconButton } from "@mui/material";
import { useTranslation } from "react-i18next";
import { BigAction, Icon, type IconName } from "@/components/ui/pictures";
import { assertImageFile, compressImage } from "@/features/equipment/lib/compressImage";
import { useCamera } from "./useCamera";
import type { CaptureMode, Shot, ShotField } from "./photos.api";

const MAX_EXTRA = 10;
const SIDES = [
  { field: "front", icon: "nic", word: "photos.front" },
  { field: "back", icon: "nicBack", word: "photos.back" },
] as const;

interface Taken extends Shot {
  url: string;
}

/** Why the photos did not arrive, in the cashier's words. */
export const sendProblem = (err: any, t: (key: string, o?: any) => string) =>
  err?.code === "duplicate_photo" ? t("photos.usedBy", { name: err?.data?.data?.name }) : err?.code === "same_photo" ? t("photos.sameSide") : !err?.status ? t("photos.noLine") : t("photos.notSent");

export interface CameraScreenProps {
  mode: CaptureMode;
  /** Who the photos are of. */
  name?: string | null;
  /** Rejects when it did not work; the photos then stay here to send again. */
  onSend: (shots: Shot[], onProgress: (pct: number) => void) => Promise<void>;
  onClose: () => void;
}

const round = { width: 48, height: 48, borderRadius: "50%", color: "#fff", bgcolor: "rgba(0,0,0,.5)", "&:hover": { bgcolor: "rgba(0,0,0,.65)" } } as const;

/**
 * One full screen for photos of a customer. ID: the camera stays on with "Front" and "Back" over it; with
 * both taken they are shown one above the other to check. Other photos: one button, as many as needed.
 */
export function CameraScreen({ mode, name, onSend, onClose }: CameraScreenProps) {
  const { t } = useTranslation();
  const [shots, setShots] = useState<Taken[]>([]);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(0);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const camera = useCamera(!checking);
  const live = camera.state === "on" || camera.state === "starting";
  const cameraFile = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const guide = useRef<HTMLDivElement>(null);
  const wanted = useRef<ShotField>("front");
  const sending = progress !== null;

  const all = useRef<Taken[]>([]);
  all.current = shots;
  useEffect(() => () => all.current.forEach((s) => URL.revokeObjectURL(s.url)), []);

  const of = (field: ShotField) => shots.find((s) => s.field === field);
  const add = (list: Shot[]) => {
    const made = list.map((s) => ({ ...s, url: URL.createObjectURL(s.blob) }));
    const replaced = new Set(made.filter((s) => s.field !== "other").map((s) => s.field));
    const next = [...all.current.filter((s) => !replaced.has(s.field)), ...made].slice(0, MAX_EXTRA);
    all.current = next;
    setShots(next);
    if (mode === "id" && next.some((s) => s.field === "front") && next.some((s) => s.field === "back")) setChecking(true);
  };
  const remove = (shot: Taken) => {
    URL.revokeObjectURL(shot.url);
    setShots((prev) => prev.filter((s) => s !== shot));
    setError(null);
    if (mode === "id") setChecking(false);
  };

  // Large enough to read the small print on a card.
  const shrink = async (blob: Blob) => (await compressImage(blob, { maxDimension: 2000, quality: 0.85 })).blob;

  const take = async (field: ShotField) => {
    if (busy) return;
    setError(null);
    if (!live) {
      wanted.current = field;
      cameraFile.current?.click(); // the phone's own camera
      return;
    }
    setBusy(true);
    try {
      const frame = await camera.shoot(guide.current);
      if (!frame) return;
      setFlash((n) => n + 1);
      navigator.vibrate?.(40);
      add([{ field, blob: await shrink(frame) }]);
    } catch {
      setError(t("photos.failed"));
    } finally {
      setBusy(false);
    }
  };

  const onFiles = async (e: ChangeEvent<HTMLInputElement>, fromGallery: boolean) => {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    if (!files.length) return;
    setError(null);
    setBusy(true);
    try {
      // From the gallery the missing sides are filled in order: front, then back.
      const missing = SIDES.map((s) => s.field).filter((f) => !of(f));
      const fields: ShotField[] = mode === "extra" ? files.map(() => "other") : fromGallery ? (missing.length ? missing : ["front", "back"]) : [wanted.current];
      const list: Shot[] = [];
      for (const [i, file] of files.slice(0, fields.length).entries()) {
        assertImageFile(file);
        list.push({ field: fields[i], blob: await shrink(file) });
      }
      add(list);
    } catch {
      setError(t("photos.notAPhoto"));
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    setError(null);
    setProgress(0);
    try {
      await onSend(all.current.map(({ field, blob }) => ({ field, blob })), setProgress);
    } catch (err: any) {
      setProgress(null);
      setError(sendProblem(err, t as any));
    }
  };

  const sideButton = ({ field, icon, word }: { field: ShotField; icon: IconName; word: string }) => {
    const done = Boolean(of(field));
    return (
      <ButtonBase
        key={field}
        focusRipple
        data-testid={`take-${field}`}
        disabled={busy || camera.state === "starting"}
        onClick={() => void take(field)}
        sx={{ flex: 1, minHeight: 84, borderRadius: "18px", flexDirection: "column", gap: "4px", fontSize: 18, fontWeight: 800, bgcolor: done ? "#fff" : "primary.main", color: done ? "#047857" : "primary.contrastText", "&.Mui-disabled": { opacity: 0.6 }, "&.Mui-focusVisible": { outline: "3px solid #fff" } }}
      >
        <Icon name={done ? "undo" : icon} size={30} />
        {done ? t("photos.again", { side: t(word) }) : t(word)}
      </ButtonBase>
    );
  };

  return (
    <Box data-testid="camera-screen" role="group" aria-label={t(mode === "id" ? "photos.idPhoto" : "photos.photos")} sx={{ position: "fixed", inset: 0, zIndex: 1500, bgcolor: "#000", color: "#fff", display: "flex", flexDirection: "column" }}>
      {!checking && (
        <>
          <Box component="video" ref={camera.video} playsInline muted autoPlay sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: live ? "block" : "none" }} />
          {/* where to hold the card */}
          {live && mode === "id" && (
            <Box ref={guide} aria-hidden="true" sx={{ position: "absolute", top: "42%", left: "50%", transform: "translate(-50%, -50%)", width: "min(90vw, calc(52vh * 1.586))", aspectRatio: "1.586", border: "3px solid rgba(255,255,255,.9)", borderRadius: "16px", boxShadow: "0 0 0 200vmax rgba(0,0,0,.28)" }} />
          )}
          {camera.state === "starting" && <CircularProgress sx={{ position: "absolute", top: "42%", left: "50%", ml: "-20px", mt: "-20px", color: "#fff" }} />}
          {!live && (
            <Box sx={{ position: "absolute", top: "30%", left: 0, right: 0, px: 4, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", fontSize: 17, fontWeight: 700 }}>
              <Icon name="cam" size={64} />
              {camera.state === "blocked" && <Box sx={{ mt: 1 }}>{t("photos.blocked")}</Box>}
            </Box>
          )}
          {flash > 0 && <Box key={flash} aria-hidden="true" sx={{ position: "absolute", inset: 0, bgcolor: "#fff", opacity: 0, pointerEvents: "none", animation: "shot .3s ease-out", "@keyframes shot": { from: { opacity: 0.8 }, to: { opacity: 0 } } }} />}
        </>
      )}

      <Box sx={{ position: "relative", display: "flex", alignItems: "center", gap: "10px", p: "12px", pt: "calc(12px + env(safe-area-inset-top))" }}>
        <IconButton aria-label={t("common.close")} onClick={onClose} disabled={sending} sx={round}><Icon name="x" size={24} /></IconButton>
        <Box sx={{ flex: 1, minWidth: 0, textAlign: "center", fontSize: 17, fontWeight: 800, textShadow: "0 1px 4px #000", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</Box>
        {!checking && camera.hasLight && (
          <IconButton aria-label={t("photos.light")} aria-pressed={camera.light} onClick={() => void camera.toggleLight()} sx={{ ...round, ...(camera.light ? { color: "#000", bgcolor: "#FFD54A" } : {}) }}><Icon name="bolt" size={24} /></IconButton>
        )}
        {checking ? <Box sx={{ width: 48 }} /> : <IconButton aria-label={t("photos.gallery")} onClick={() => gallery.current?.click()} disabled={busy} sx={round}><Icon name="pic" size={24} /></IconButton>}
      </Box>

      {checking ? (
        <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "12px", px: "14px", maxWidth: 640, width: "100%", mx: "auto" }}>
          {SIDES.map(({ field, word }) => {
            const shot = of(field);
            if (!shot) return null;
            return (
              <Box key={field} data-testid={`check-${field}`} sx={{ position: "relative", flex: 1, minHeight: 0, borderRadius: "14px", overflow: "hidden", bgcolor: "#1c1c1e" }}>
                <Box component="img" src={shot.url} alt={t(word)} sx={{ width: "100%", height: "100%", objectFit: "contain" }} />
                <ButtonBase focusRipple disabled={sending} onClick={() => remove(shot)} sx={{ position: "absolute", top: 8, right: 8, minHeight: 48, px: "14px", gap: "8px", borderRadius: "24px", fontSize: 16, fontWeight: 800, bgcolor: "#B91C1C", color: "#fff" }}>
                  <Icon name="undo" size={20} /> {t("photos.again", { side: t(word) })}
                </ButtonBase>
              </Box>
            );
          })}
        </Box>
      ) : (
        <Box sx={{ flex: 1 }} />
      )}

      <Box sx={{ position: "relative", p: "14px", pb: "calc(18px + env(safe-area-inset-bottom))", display: "flex", flexDirection: "column", gap: "12px", width: "100%", maxWidth: 640, mx: "auto" }}>
        {error && <Box role="alert" sx={{ p: "12px 14px", borderRadius: "12px", bgcolor: "#FBE0DD", color: "#9F1D1D", fontSize: 16, fontWeight: 800, textAlign: "center" }}>{error}</Box>}
        {!checking && mode === "id" && (
          <>
            {shots.length === 1 && (
              <ButtonBase focusRipple onClick={() => setChecking(true)} sx={{ alignSelf: "center", minHeight: 44, px: "18px", borderRadius: "22px", bgcolor: "rgba(0,0,0,.55)", fontSize: 15, fontWeight: 700 }}>{t("photos.oneSide")}</ButtonBase>
            )}
            <Box sx={{ display: "flex", gap: "12px" }}>{SIDES.map(sideButton)}</Box>
          </>
        )}
        {!checking && mode === "extra" && (
          <>
            {shots.length > 0 && (
              <Box sx={{ display: "flex", gap: "8px", overflowX: "auto", py: "4px" }}>
                {shots.map((s) => (
                  <ButtonBase key={s.url} aria-label={t("common.delete")} disabled={sending} onClick={() => remove(s)} sx={{ position: "relative", flexShrink: 0, width: 68, height: 68, borderRadius: "10px", overflow: "hidden", border: "2px solid #fff" }}>
                    <Box component="img" src={s.url} alt="" sx={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    <Box component="span" sx={{ position: "absolute", top: 0, right: 0, p: "3px", lineHeight: 0, bgcolor: "#B91C1C", borderBottomLeftRadius: "8px" }}><Icon name="x" size={15} /></Box>
                  </ButtonBase>
                ))}
              </Box>
            )}
            <Box sx={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <Box sx={{ flex: 1 }} />
              <ButtonBase data-testid="take-other" aria-label={t("photos.take")} disabled={busy || sending || shots.length >= MAX_EXTRA || camera.state === "starting"} onClick={() => void take("other")} sx={{ width: 80, height: 80, borderRadius: "50%", border: "5px solid #fff", bgcolor: "primary.main", color: "primary.contrastText", "&.Mui-disabled": { opacity: 0.5 } }}>
                <Icon name="cam" size={32} />
              </ButtonBase>
              <Box sx={{ flex: 1, display: "flex" }}>
                {shots.length > 0 && <BigAction data-testid="send-photos" label={sending ? `${progress}%` : t("photos.done")} count={shots.length} disabled={busy || sending} onClick={() => void send()} />}
              </Box>
            </Box>
          </>
        )}
        {checking && <BigAction data-testid="send-photos" sx={{ flex: "none" }} icons={[<Icon key="i" name="ok" size={26} />]} label={sending ? `${progress}%` : t("photos.done")} disabled={sending} onClick={() => void send()} />}
      </Box>

      <input ref={cameraFile} type="file" accept="image/*" capture="environment" hidden data-testid="camera-file" onChange={(e) => void onFiles(e, false)} />
      <input ref={gallery} type="file" accept="image/*" multiple hidden data-testid="gallery-file" onChange={(e) => void onFiles(e, true)} />
    </Box>
  );
}
