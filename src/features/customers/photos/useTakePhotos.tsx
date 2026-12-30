import { useEffect, useRef, useState, type ReactNode } from "react";
import { Box, Button, CircularProgress, Dialog } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/ui/pictures";
import { TONES } from "@/features/invoices/components/billWindow/parts";
import { CameraScreen, sendProblem } from "./CameraScreen";
import { askPhone, cancelAskPhone, uploadCustomerPhotos, usePhoneRequest, type CaptureMode, type CustomerPhoto, type Shot } from "./photos.api";

const onAPhone = () => Boolean(window.matchMedia?.("(pointer: coarse)")?.matches);

/**
 * "Take the photos": on a phone the camera opens right here; at the counter the paired phone's camera opens
 * by itself, and without a paired phone this computer's camera (or its files) is used.
 * Put `ui` anywhere on the screen.
 */
export function useTakePhotos({ customerId, name, onPhotos, background }: { customerId: number | null; name?: string; onPhotos: (photos: CustomerPhoto[]) => void; /** The camera closes at once and the photos go up while the cashier types. */ background?: boolean }): { take: (mode: CaptureMode) => void; waiting: boolean; sending: boolean; ui: ReactNode } {
  const { t } = useTranslation();
  const [here, setHere] = useState<CaptureMode | null>(null);
  const [phone, setPhone] = useState<{ token: string; mode: CaptureMode } | null>(null);
  const [asking, setAsking] = useState(false);
  const [upload, setUpload] = useState<{ shots: Shot[]; pct: number; problem: string | null } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const request = usePhoneRequest(phone?.token ?? null).data;
  const done = useRef(onPhotos);
  done.current = onPhotos;

  useEffect(() => {
    if (!phone || !request || request.token !== phone.token || request.status === "PENDING") return;
    setPhone(null);
    if (request.status === "COMPLETED") done.current(request.photos ?? []);
    else setNote(t("photos.phoneStopped"));
  }, [request, phone, t]);

  // Leaving the screen lets the phone go.
  const open = useRef<string | null>(null);
  open.current = phone?.token ?? null;
  useEffect(() => () => void (open.current && cancelAskPhone(open.current).catch(() => {})), []);

  const take = async (mode: CaptureMode) => {
    if (asking || phone || (upload && !upload.problem)) return;
    setUpload(null);
    setNote(null);
    if (onAPhone()) return setHere(mode);
    setAsking(true);
    try {
      const asked = await askPhone({ kind: mode, customer_id: customerId, label: name });
      if (asked?.token) setPhone({ token: asked.token, mode });
      else setHere(mode);
    } catch {
      setHere(mode); // no paired phone
    } finally {
      setAsking(false);
    }
  };

  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  const sendBehind = async (shots: Shot[]) => {
    setUpload({ shots, pct: 0, problem: null });
    try {
      const photos = await uploadCustomerPhotos(customerId, shots, (pct) => alive.current && setUpload((u) => u && { ...u, pct }));
      if (!alive.current) return;
      setUpload(null);
      done.current(photos);
    } catch (err) {
      if (alive.current) setUpload({ shots, pct: 0, problem: sendProblem(err, t) });
    }
  };

  const letGo = () => {
    if (phone) void cancelAskPhone(phone.token).catch(() => {});
    setPhone(null);
  };

  const ui = (
    <>
      {phone && (
        <Box data-testid="look-at-phone" role="status" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 12px", p: "12px 14px", borderRadius: "12px", ...TONES.out }}>
          <Box component="span" sx={{ lineHeight: 0, animation: "ring 1.2s ease-in-out infinite", "@keyframes ring": { "0%,100%": { transform: "rotate(-9deg)" }, "50%": { transform: "rotate(9deg)" } }, "@media (prefers-reduced-motion: reduce)": { animation: "none" } }}><Icon name="phone" size={34} /></Box>
          <Box sx={{ flex: "1 1 120px", fontSize: 17, fontWeight: 800 }}>{t("photos.lookAtPhone")}</Box>
          <Button color="inherit" onClick={() => { const { mode } = phone; letGo(); setHere(mode); }} sx={{ minHeight: 44, fontWeight: 700, textTransform: "none" }}>{t("photos.useThis")}</Button>
          <Button color="inherit" onClick={letGo} sx={{ minHeight: 44, fontWeight: 700, textTransform: "none" }}>{t("common.cancel")}</Button>
        </Box>
      )}
      {upload && (
        <Box role={upload.problem ? "alert" : "status"} data-testid="photos-going-up" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 12px", p: "10px 14px", borderRadius: "12px", fontSize: 16, fontWeight: 800, ...(upload.problem ? TONES.late : TONES.out) }}>
          {upload.problem ? <Icon name="x" size={24} /> : <CircularProgress size={22} color="inherit" />}
          <Box sx={{ flex: "1 1 120px", fontVariantNumeric: "tabular-nums" }}>{upload.problem ?? `${t("photos.sending")} ${upload.pct}%`}</Box>
          {upload.problem && <Button color="inherit" onClick={() => void sendBehind(upload.shots)} sx={{ minHeight: 44, fontWeight: 800, textTransform: "none" }}>{t("photos.sendAgain")}</Button>}
          {upload.problem && <Button color="inherit" onClick={() => setUpload(null)} sx={{ minHeight: 44, fontWeight: 700, textTransform: "none" }}>{t("common.cancel")}</Button>}
        </Box>
      )}
      {note && <Box role="alert" sx={{ fontSize: 15, fontWeight: 700, color: TONES.late.color }}>{note}</Box>}
      {here && (
        <Dialog open fullScreen transitionDuration={0} onClose={() => setHere(null)} sx={{ zIndex: 1500 }} slotProps={{ paper: { sx: { bgcolor: "#000" } } }}>
          <CameraScreen
            mode={here}
            name={name}
            onClose={() => setHere(null)}
            onSend={async (shots, onProgress) => {
              if (background) {
                setHere(null);
                void sendBehind(shots);
                return;
              }
              const photos = await uploadCustomerPhotos(customerId, shots, onProgress);
              setHere(null);
              done.current(photos);
            }}
          />
        </Dialog>
      )}
    </>
  );
  return { take: (mode) => void take(mode), waiting: Boolean(phone) || asking || Boolean(upload && !upload.problem), sending: Boolean(upload && !upload.problem), ui };
}
