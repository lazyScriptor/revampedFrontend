// The paired phone: the counter asked for photos, so this opens by itself with the camera running.
import { useCallback, useEffect, useState } from "react";
import { Box, ButtonBase, CircularProgress } from "@mui/material";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/ui/pictures";
import { getDeviceId } from "@/features/signatures/lib/deviceId";
import { markRequestFinished, useDeviceManifest, useScreenWakeLock } from "@/features/signatures/lib/deviceShell";
import { useDevicePhotoRequest } from "@/features/equipment/hooks/useEquipmentPhoto";
import { PhonePhotoPage } from "@/features/equipment/components/PhonePhotoPage";
import { CameraScreen } from "./CameraScreen";
import { sendPhotosFromPhone, type CaptureMode, type Shot } from "./photos.api";

export function PhoneCameraPage({ token }: { token: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const deviceId = getDeviceId();
  const request = useDevicePhotoRequest(deviceId, token);
  const [end, setEnd] = useState<"sent" | "stopped" | null>(null);
  useDeviceManifest();
  useScreenWakeLock();

  const kind = (request.data as any)?.kind as CaptureMode | "equipment" | undefined;
  const status = request.data?.status;
  const forCustomer = kind === "id" || kind === "extra";

  const leave = useCallback(() => {
    markRequestFinished(token);
    client.removeQueries({ queryKey: ["devices", "pending-photos"] });
    void navigate({ to: "/device", replace: true });
  }, [token, client, navigate]);

  // The counter cancelled it, or it took too long.
  useEffect(() => {
    if (forCustomer && status && status !== "PENDING") setEnd((e) => e ?? (status === "COMPLETED" ? "sent" : "stopped"));
  }, [forCustomer, status]);
  useEffect(() => {
    if (!end) return;
    const id = setTimeout(leave, end === "sent" ? 1200 : 2500);
    return () => clearTimeout(id);
  }, [end, leave]);

  const send = async (shots: Shot[], onProgress: (pct: number) => void) => {
    try {
      await sendPhotosFromPhone(deviceId!, token, shots, onProgress);
    } catch (err: any) {
      if (err?.status === 410) return setEnd("stopped");
      // They did arrive the first time; only the answer was lost.
      if (err?.code !== "already_sent") throw err;
    }
    markRequestFinished(token);
    setEnd("sent");
  };

  if (!deviceId || request.isError || kind === "equipment" || (request.data && !forCustomer)) return <PhonePhotoPage token={token} />;
  if (end) {
    return (
      <ButtonBase onClick={leave} sx={{ position: "fixed", inset: 0, zIndex: 1500, flexDirection: "column", gap: "10px", fontSize: 22, fontWeight: 800, color: "#fff", bgcolor: end === "sent" ? "#047857" : "#0f172a" }}>
        <Icon name={end === "sent" ? "ok" : "x"} size={96} />
        {t(end === "sent" ? "photos.sent" : "photos.stopped")}
      </ButtonBase>
    );
  }
  if (!request.data) return <Box sx={{ position: "fixed", inset: 0, bgcolor: "#000", display: "grid", placeItems: "center" }}><CircularProgress sx={{ color: "#fff" }} /></Box>;
  return <CameraScreen mode={kind as CaptureMode} name={(request.data as any).label} onSend={send} onClose={leave} />;
}
