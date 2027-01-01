import { useState } from "react";
import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { BigAction, Icon } from "@/components/ui/pictures";
import { TONES } from "@/features/invoices/components/billWindow/parts";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/useAuthStore";
import { EquipmentNumberBadge } from "../components/EquipmentNumberBadge";
import { EquipmentPhotoDialog } from "../components/EquipmentPhotoDialog";
import type { Equipment } from "../schemas/equipment.schema";

/** After adding: the numbers to write on the machines, a photo with the phone, and the next one. */
export function SavedMachines({ machines, photoMissing, hasPhoto, onAnother, onDone }: { machines: Equipment[]; photoMissing: boolean; hasPhoto: boolean; onAnother: () => void; onDone: () => void }) {
  const { t } = useTranslation();
  const mayAddPhoto = useAuthStore((s) => s.hasPermission("equipment:edit"));
  const [photo, setPhoto] = useState(false);
  const [added, setAdded] = useState(false);
  const one = machines.length === 1 ? machines[0] : null;
  return (
    <Box data-testid="machine-saved" sx={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <Box role="status" sx={{ display: "flex", alignItems: "center", gap: "12px", p: "14px", borderRadius: "12px", fontSize: 19, fontWeight: 800, ...TONES.back }}>
        <Icon name="ok" size={30} />
        {t("machineForm.saved", { count: machines.length })}
      </Box>
      <Box sx={{ fontSize: 16, fontWeight: 700 }}>{t("machineForm.writeNumber", { count: machines.length })}</Box>
      <Box sx={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: 260, overflowY: "auto" }}>
        {machines.map((m) => (
          <Box key={m.equipment_id} sx={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
            <EquipmentNumberBadge value={m.serial_number} size="lg" />
            <Box sx={{ minWidth: 0, fontSize: 16, fontWeight: 700, overflowWrap: "anywhere" }}>{m.equipment_name}</Box>
          </Box>
        ))}
      </Box>
      {photoMissing && !added && <Box role="alert" sx={{ p: "10px 14px", borderRadius: "10px", fontSize: 15, fontWeight: 800, ...TONES.late }}>{t("machineForm.photoMissing")}</Box>}
      {one && mayAddPhoto && (photoMissing || !hasPhoto) && !added && <BigAction type="button" tone="soft" sx={{ flex: "none" }} icons={[<Icon key="i" name="cam" size={24} />]} label={t("photos.take")} onClick={() => setPhoto(true)} />}
      <BigAction type="button" autoFocus sx={{ flex: "none" }} icons={[<Icon key="i" name="plus" size={24} />]} label={t("machineForm.another")} onClick={onAnother} />
      <BigAction type="button" tone="soft" sx={{ flex: "none" }} label={t("machineForm.done")} onClick={onDone} />
      {one && (
        <EquipmentPhotoDialog
          open={photo}
          equipment={one as any}
          onClose={async () => {
            setPhoto(false);
            const body: any = await api.get(`/equipment/${one.equipment_id}`).catch(() => null);
            setAdded(Boolean(body?.data?.equipment?.image_url));
          }}
        />
      )}
    </Box>
  );
}
