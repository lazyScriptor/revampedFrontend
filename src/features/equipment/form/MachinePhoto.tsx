import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Box, CircularProgress } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { MachinePicture } from "@/components/ui/pictures";
import { TONES } from "@/features/invoices/components/billWindow/parts";
import { useAuthStore } from "@/stores/useAuthStore";
import { CompressError, assertImageFile, compressImage } from "../lib/compressImage";
import { EquipmentPhotoDialog } from "../components/EquipmentPhotoDialog";
import type { Equipment } from "../schemas/equipment.schema";
import { SmallButton } from "./parts";

const SIZE = 92;
const onAPhone = () => Boolean(window.matchMedia?.("(pointer: coarse)")?.matches);

/** A saved machine's photo: changed in the same window as in the list, and kept straight away. */
export function SavedPhoto({ machine, name, group }: { machine: Equipment; name: string; group?: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { data } = useQuery({
    queryKey: ["equipment", "form-image", machine.equipment_id],
    queryFn: async () => {
      const body: any = await api.get(`/equipment/${machine.equipment_id}`);
      return (body?.data?.equipment ?? body?.equipment ?? body?.data ?? null) as Equipment | null;
    },
  });
  const now = data ?? machine;
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: "14px" }}>
      <MachinePicture name={name || machine.equipment_name} category={group} imageUrl={now.image_url} seed={machine.equipment_id} size={SIZE} />
      <SmallButton icon="cam" onClick={() => setOpen(true)}>{t(now.image_url ? "machineForm.otherPhoto" : "machineForm.photo")}</SmallButton>
      <EquipmentPhotoDialog open={open} equipment={now as any} onClose={() => setOpen(false)} />
    </Box>
  );
}

/** A new machine's photo waits here and goes up once the machine is saved. */
export function NewPhoto({ name, group, photo, onChange }: { name: string; group?: string; photo: Blob | null; onChange: (photo: Blob | null) => void }) {
  const { t } = useTranslation();
  // Saving a photo is a change to a machine, so it takes that right.
  const mayAdd = useAuthStore((s) => s.hasPermission("equipment:edit"));
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!photo) return setUrl(null);
    const made = URL.createObjectURL(photo);
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [photo]);

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // the same file can be chosen again
    if (!file) return;
    setProblem(null);
    setBusy(true);
    try {
      assertImageFile(file);
      onChange((await compressImage(file)).blob);
    } catch (err) {
      setProblem(t(err instanceof CompressError ? `equipment.photo.errors.${err.code}` : "equipment.photo.errors.unreadable"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: "14px" }}>
        {url ? <Box component="img" data-testid="new-photo" src={url} alt="" sx={{ width: SIZE, height: SIZE, borderRadius: "11px", objectFit: "cover", flexShrink: 0 }} /> : <MachinePicture name={name || "?"} category={group} seed={name} size={SIZE} />}
        {mayAdd && (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
            <input ref={files} type="file" accept="image/*" hidden aria-label={t("machineForm.photo")} onChange={pick} />
            {busy ? (
              <CircularProgress size={26} />
            ) : (
              <>
                {onAPhone() && <SmallButton icon="cam" onClick={() => camera.current?.click()}>{t("photos.take")}</SmallButton>}
                <SmallButton icon="pic" onClick={() => files.current?.click()}>{t(photo ? "machineForm.otherPhoto" : onAPhone() ? "photos.gallery" : "machineForm.photo")}</SmallButton>
                {photo && <SmallButton icon="bin" onClick={() => onChange(null)}>{t("machineForm.noPhoto")}</SmallButton>}
              </>
            )}
          </Box>
        )}
      </Box>
      {problem && <Box role="alert" sx={{ p: "9px 12px", borderRadius: "10px", fontSize: 15, fontWeight: 700, ...TONES.late }}>{problem}</Box>}
    </Box>
  );
}
