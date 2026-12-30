import { useCallback, useEffect, useRef, useState } from "react";

export type CameraState = "starting" | "on" | "blocked" | "none";

/** The back camera, kept on while `active`. Comes back by itself after the phone was locked or another app was used. */
export function useCamera(active: boolean) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const turn = useRef(0);
  const [state, setState] = useState<CameraState>("starting");
  const [hasLight, setHasLight] = useState(false);
  const [light, setLight] = useState(false);

  const stop = useCallback(() => {
    turn.current += 1;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setLight(false);
  }, []);

  const start = useCallback(async () => {
    stop();
    const mine = turn.current;
    setState("starting");
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) return setState("none");
    try {
      const got = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1440 } } });
      // Closed, or started again, while the phone was asking for permission.
      if (mine !== turn.current) return got.getTracks().forEach((t) => t.stop());
      stream.current = got;
      setHasLight(Boolean((got.getVideoTracks()[0]?.getCapabilities?.() as any)?.torch));
      if (video.current) {
        video.current.srcObject = got;
        await video.current.play().catch(() => {});
      }
      setState("on");
    } catch (err) {
      if (mine !== turn.current) return;
      const name = (err as { name?: string })?.name;
      setState(name === "NotAllowedError" || name === "SecurityError" ? "blocked" : "none");
    }
  }, [stop]);

  useEffect(() => {
    if (!active) return;
    void start();
    const back = () => {
      const track = stream.current?.getVideoTracks()[0];
      if (document.visibilityState === "visible" && track && (track.readyState === "ended" || track.muted)) void start();
    };
    document.addEventListener("visibilitychange", back);
    return () => {
      document.removeEventListener("visibilitychange", back);
      stop();
    };
  }, [active, start, stop]);

  const toggleLight = async () => {
    try {
      await stream.current?.getVideoTracks()[0]?.applyConstraints({ advanced: [{ torch: !light } as any] });
      setLight(!light);
    } catch {
      setHasLight(false);
    }
  };

  /** What is seen on the screen, or only the part around `frame`; null while the picture is not there yet. */
  const shoot = async (frame?: HTMLElement | null): Promise<Blob | null> => {
    const v = video.current;
    if (!v?.videoWidth) return null;
    const box = v.clientWidth && v.clientHeight ? v.clientWidth / v.clientHeight : v.videoWidth / v.videoHeight;
    const w = Math.min(v.videoWidth, v.videoHeight * box);
    const h = Math.min(v.videoHeight, v.videoWidth / box);
    let area = { x: (v.videoWidth - w) / 2, y: (v.videoHeight - h) / 2, w, h };
    const seen = v.getBoundingClientRect();
    const card = frame?.getBoundingClientRect();
    if (card?.width && seen.width) {
      // A wide edge around the frame, so a card held a little off is still whole.
      const scale = w / seen.width;
      const edge = card.width * 0.12;
      const left = Math.max(0, card.left - seen.left - edge);
      const top = Math.max(0, card.top - seen.top - edge);
      const right = Math.min(seen.width, card.right - seen.left + edge);
      const bottom = Math.min(seen.height, card.bottom - seen.top + edge);
      area = { x: area.x + left * scale, y: area.y + top * scale, w: (right - left) * scale, h: (bottom - top) * scale };
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(area.w);
    canvas.height = Math.round(area.h);
    canvas.getContext("2d")!.drawImage(v, area.x, area.y, area.w, area.h, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.95));
  };

  return { video, state, start, shoot, hasLight, light, toggleLight };
}
