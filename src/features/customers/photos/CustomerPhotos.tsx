import { useFeature } from "@/features/plan/usePlan";
import { useEffect, useRef, useState } from "react";
import { Box, ButtonBase, CircularProgress, Dialog, DialogContent, IconButton } from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { DialogHead, Icon, dialogPaper, type IconName } from "@/components/ui/pictures";
import { useAuthStore } from "@/stores/useAuthStore";
import { customerPhotosKey, deletePhoto, useCustomerPhotos, usePhotoUrl, type CustomerPhoto } from "./photos.api";
import { useTakePhotos } from "./useTakePhotos";

function Picture({ photo, fit = "cover", alt }: { photo: CustomerPhoto; fit?: "cover" | "contain"; alt: string }) {
  const { url, isError } = usePhotoUrl(photo.photo_id);
  if (isError) return <Icon name="broke" size={26} />;
  if (!url) return <CircularProgress size={22} />;
  return <Box component="img" src={url} alt={alt} sx={{ width: "100%", height: "100%", objectFit: fit, display: "block" }} />;
}

const tile = { position: "relative", overflow: "hidden", borderRadius: "12px", bgcolor: "surface.muted", color: "text.secondary", "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" } } as const;
const empty = { border: "2px dashed", borderColor: "divider", flexDirection: "column", gap: "4px", fontSize: 15, fontWeight: 700, color: "text.primary" } as const;

/** One photo, large. */
function Viewer({ photos, start, onClose, onDeleted }: { photos: CustomerPhoto[]; start: CustomerPhoto; onClose: () => void; onDeleted: (p: CustomerPhoto) => void }) {
  const { t } = useTranslation();
  const [at, setAt] = useState(Math.max(0, photos.findIndex((p) => p.photo_id === start.photo_id)));
  const [sure, setSure] = useState(false);
  const mayDelete = useAuthStore((s) => s.hasPermission("customer:edit"));
  const photo = photos[at];
  if (!photo) return null;
  const go = (step: number) => {
    setSure(false);
    setAt((i) => (i + step + photos.length) % photos.length);
  };
  const button = { width: 52, height: 52, color: "#fff", bgcolor: "rgba(0,0,0,.55)", "&:hover": { bgcolor: "rgba(0,0,0,.75)" } } as const;
  return (
    <Dialog open fullScreen onClose={onClose} aria-label={t("photos.photos")} onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }} slotProps={{ paper: { sx: { bgcolor: "#000", color: "#fff" } } }}>
      <Box sx={{ flex: 1, minHeight: 0, display: "grid", placeItems: "center", "& > img": { minHeight: 0 } }}><Picture key={photo.photo_id} photo={photo} fit="contain" alt="" /></Box>
      <IconButton autoFocus aria-label={t("common.close")} onClick={onClose} sx={{ ...button, position: "absolute", top: 12, right: 12 }}><Icon name="x" size={26} /></IconButton>
      {photos.length > 1 && (
        <>
          <IconButton aria-label={t("photos.previous")} onClick={() => go(-1)} sx={{ ...button, position: "absolute", left: 12, top: "50%", mt: "-26px", "& svg": { transform: "scaleX(-1)" } }}><Icon name="go" size={26} /></IconButton>
          <IconButton aria-label={t("photos.next")} onClick={() => go(1)} sx={{ ...button, position: "absolute", right: 12, top: "50%", mt: "-26px" }}><Icon name="go" size={26} /></IconButton>
        </>
      )}
      {mayDelete && (
        <ButtonBase
          focusRipple
          onClick={() => (sure ? void deletePhoto(photo.photo_id).then(() => { onDeleted(photo); onClose(); }).catch(() => setSure(false)) : setSure(true))}
          sx={{ position: "absolute", bottom: "calc(18px + env(safe-area-inset-bottom))", left: "50%", transform: "translateX(-50%)", minHeight: 52, px: "18px", gap: "8px", borderRadius: "26px", fontSize: 16, fontWeight: 800, bgcolor: sure ? "#B91C1C" : "rgba(0,0,0,.6)" }}
        >
          <Icon name="bin" size={22} /> {t(sure ? "photos.sureDelete" : "common.delete")}
        </ButtonBase>
      )}
    </Dialog>
  );
}

/** The two sides of the ID, and every other photo of this customer. */
export function CustomerPhotos({ customerId, name, photos, onChange, onFresh, onSending }: { customerId: number | null; name?: string; photos: CustomerPhoto[]; onChange: (photos: CustomerPhoto[]) => void; /** Photos that arrived just now. */ onFresh?: (photos: CustomerPhoto[]) => void; onSending?: (sending: boolean) => void }) {
  const { t } = useTranslation();
  const [shown, setShown] = useState<CustomerPhoto | null>(null);
  const photosOn = useFeature("customers.id_photos");
  const mayAdd = useAuthStore((s) => s.hasAnyPermission("customer:create", "customer:edit")) && photosOn;
  const { take, waiting, sending, ui } = useTakePhotos({
    customerId,
    name,
    background: true,
    onPhotos: (fresh) => {
      const newId = fresh.some((p) => p.kind !== "other");
      onChange([...fresh, ...photos.map((p) => (newId ? { ...p, kind: "other" as const } : p))]);
      onFresh?.(fresh);
    },
  });
  const tellSending = useRef(onSending);
  tellSending.current = onSending;
  useEffect(() => tellSending.current?.(sending), [sending]);
  const id = photos.filter((p) => p.kind !== "other").sort((a, b) => (a.kind === "id_front" ? -1 : b.kind === "id_front" ? 1 : 0));
  const others = photos.filter((p) => p.kind === "other");
  const side = (icon: IconName, word: string) => (
    <Box key={word} component="span" sx={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "2px" }}><Icon name={icon} size={38} />{t(word)}</Box>
  );

  // Left out of the plan: photos already taken stay visible, new ones can't be added.
  if (!photosOn && photos.length === 0) return null;
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      {ui}
      {id.length === 0 && mayAdd && (
        <ButtonBase focusRipple data-testid="take-id" disabled={waiting} onClick={() => take("id")} sx={{ ...tile, ...empty, width: "100%", minHeight: 118, p: "12px", "&.Mui-disabled": { opacity: 0.5 } }}>
          <Box component="span" sx={{ display: "flex", width: "100%", maxWidth: 260, color: "text.secondary" }}>{side("nic", "photos.front")}{side("nicBack", "photos.back")}</Box>
          <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: 17, fontWeight: 800 }}><Icon name="cam" size={24} />{t("photos.idPhoto")}</Box>
        </ButtonBase>
      )}
      {id.length > 0 && (
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
          {id.map((p) => (
            <ButtonBase key={p.photo_id} data-testid={p.kind} onClick={() => setShown(p)} sx={{ ...tile, aspectRatio: "1.586" }}><Picture photo={p} alt={t(p.kind === "id_front" ? "photos.front" : "photos.back")} /></ButtonBase>
          ))}
        </Box>
      )}
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        {others.map((p) => (
          <ButtonBase key={p.photo_id} data-testid="other-photo" onClick={() => setShown(p)} sx={{ ...tile, width: 72, height: 72 }}><Picture photo={p} alt={t("photos.photos")} /></ButtonBase>
        ))}
        {mayAdd && (
          <ButtonBase focusRipple data-testid="take-other-photos" disabled={waiting} onClick={() => take("extra")} title={t("photos.moreHint")} sx={{ ...tile, ...empty, flexDirection: "row", height: others.length ? 72 : 48, px: "14px", "&.Mui-disabled": { opacity: 0.5 } }}>
            <Icon name="plus" size={20} />{t("photos.more")}
          </ButtonBase>
        )}
        {id.length > 0 && mayAdd && (
          <ButtonBase focusRipple data-testid="take-id" disabled={waiting} onClick={() => take("id")} sx={{ ...tile, ...empty, flexDirection: "row", height: others.length ? 72 : 48, px: "14px", "&.Mui-disabled": { opacity: 0.5 } }}>
            <Icon name="cam" size={20} />{t("photos.newId")}
          </ButtonBase>
        )}
      </Box>
      {shown && <Viewer photos={[...id, ...others]} start={shown} onClose={() => setShown(null)} onDeleted={(gone) => onChange(photos.filter((p) => p.photo_id !== gone.photo_id))} />}
    </Box>
  );
}

/** The same for a saved customer: loads their photos and keeps every screen up to date. */
export function SavedCustomerPhotos({ customerId, name }: { customerId: number; name?: string }) {
  const client = useQueryClient();
  const { data = [] } = useCustomerPhotos(customerId);
  return (
    <CustomerPhotos
      customerId={customerId}
      name={name}
      photos={data}
      onChange={(photos) => {
        client.setQueryData(customerPhotosKey(customerId), photos);
        void client.invalidateQueries({ queryKey: customerPhotosKey(customerId) });
      }}
    />
  );
}

/** On the new bill: take the ID photo when it is missing, look at the photos when it is there. */
export function CustomerPhotoButton({ customerId, name }: { customerId: number; name: string }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const { data, isSuccess } = useCustomerPhotos(customerId);
  const [open, setOpen] = useState(false);
  const photosOn = useFeature("customers.id_photos");
  const mayAdd = useAuthStore((s) => s.hasAnyPermission("customer:create", "customer:edit")) && photosOn;
  const { take, waiting, ui } = useTakePhotos({ customerId, name, onPhotos: () => void client.invalidateQueries({ queryKey: customerPhotosKey(customerId) }) });
  if (!isSuccess) return null;
  const hasId = data.some((p) => p.kind !== "other");
  if (!hasId && !mayAdd) return null;
  return (
    <>
      {ui}
      {!waiting && (
        <ButtonBase
          focusRipple
          data-testid={hasId ? "see-photos" : "missing-id"}
          onClick={() => (hasId ? setOpen(true) : take("id"))}
          sx={{ ...tile, minHeight: 48, px: "14px", gap: "8px", fontSize: 15, fontWeight: 800, color: hasId ? "var(--gg-good, #047857)" : "text.primary", ...(hasId ? {} : { border: "2px dashed", borderColor: "primary.main", bgcolor: "transparent" }) }}
        >
          <Icon name={hasId ? "ok" : "cam"} size={22} />{t("photos.idPhoto")}
        </ButtonBase>
      )}
      {open && (
        <Dialog open onClose={() => setOpen(false)} maxWidth="xs" fullWidth aria-labelledby="customer-photos-title" slotProps={{ paper: dialogPaper }}>
          <DialogHead id="customer-photos-title" picture={<Icon name="nic" size={26} />} title={name} onClose={() => setOpen(false)} closeLabel={t("common.close")} />
          <DialogContent dividers><SavedCustomerPhotos customerId={customerId} name={name} /></DialogContent>
        </Dialog>
      )}
    </>
  );
}
