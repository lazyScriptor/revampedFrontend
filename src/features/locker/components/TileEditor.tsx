import { useEffect, useState } from "react";
import { Box, Button, ButtonBase, Dialog, InputBase, Tooltip, Typography } from "@mui/material";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { useTranslation } from "react-i18next";

import { compressImage } from "@/features/equipment/lib/compressImage";
import { tk } from "@/i18n/marker";
import { useSaveTile } from "../hooks/useLocker";
import type { LockerTile, TileKind } from "../api/locker.api";
import { useTileName } from "../lib/tileName";
import { TileFace } from "./art";

const KINDS = [
  { kind: "person", icon: PersonOutlinedIcon, label: tk("locker.edit.person"), hint: tk("locker.edit.personHint") },
  { kind: "place", icon: HomeOutlinedIcon, label: tk("locker.edit.place"), hint: tk("locker.edit.placeHint") },
  { kind: "expense", icon: ReceiptLongOutlinedIcon, label: tk("locker.edit.expense"), hint: tk("locker.edit.expenseHint") },
] as const;

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/** Owner: add a button, or change its photo and name. `tile` null = a new one. */
export function TileEditor({ open, tile, onClose }: { open: boolean; tile: LockerTile | null; onClose: () => void }) {
  const { t } = useTranslation();
  const tileName = useTileName();
  const save = useSaveTile();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<TileKind>("person");
  const [photo, setPhoto] = useState<string | null | undefined>(undefined); // undefined = unchanged
  const [badPhoto, setBadPhoto] = useState(false);
  const shownName = tile ? tileName(tile) : "";

  useEffect(() => {
    if (!open) return;
    setName(shownName);
    setKind(tile?.kind ?? "person");
    setPhoto(undefined);
    setBadPhoto(false);
    save.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tile?.tile_id]);

  const pick = async (file?: File) => {
    if (!file) return;
    try {
      setPhoto(await toDataUrl((await compressImage(file, { maxDimension: 420, quality: 0.8 })).blob));
      setBadPhoto(false);
    } catch {
      setBadPhoto(true);
    }
  };
  const submit = (extra: { is_hidden?: boolean } = {}) =>
    save.mutate(
      {
        ...(tile ? { tile_id: tile.tile_id } : { kind }),
        // A built-in button keeps following the app language until its name is really changed.
        ...(name.trim() !== shownName ? { name: name.trim() } : {}),
        ...(photo !== undefined ? { photo } : {}),
        ...extra,
      },
      { onSuccess: onClose },
    );
  const face = { tile_id: tile?.tile_id ?? 0, system_key: tile?.system_key ?? null, icon: tile ? tile.icon : kind === "place" ? "home" : kind === "expense" ? "bill" : null, photo: photo === undefined ? tile?.photo ?? null : photo };
  const error = badPhoto ? t("locker.edit.badPhoto") : save.isError ? (save.error as any)?.message || t("locker.errors.saveFailed") : null;
  const flat = { height: 52, borderRadius: "10px", fontWeight: 800 } as const;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth slotProps={{ paper: { "aria-label": shownName || t("locker.edit.add"), sx: { borderRadius: "16px", p: 2.25, maxWidth: 360 } } }}>
      <Box component="form" onSubmit={(e) => { e.preventDefault(); if (name.trim()) submit(); }} sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
        <Box component="label" sx={{ position: "relative", alignSelf: "center", width: 150, height: 150, borderRadius: "16px", overflow: "hidden", cursor: "pointer", "&:focus-within": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: 2 } }}>
          <TileFace tile={face} name={name || "?"} />
          <Box component="span" sx={{ position: "absolute", right: 8, bottom: 8, width: 44, height: 44, borderRadius: "10px", bgcolor: "secondary.main", color: "secondary.contrastText", display: "grid", placeItems: "center" }}>
            <PhotoCameraIcon />
          </Box>
          <input type="file" accept="image/*" aria-label={t("locker.edit.photo")} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} style={{ position: "absolute", opacity: 0, width: 1, height: 1 }} />
        </Box>
        <InputBase value={name} onChange={(e) => setName(e.target.value)} placeholder={t("common.name")} slotProps={{ input: { "aria-label": t("common.name"), maxLength: 40 } }} sx={{ height: 48, px: 1.5, border: "1px solid", borderColor: "border.strong", borderRadius: "10px", fontSize: "1rem", fontWeight: 600 }} />
        {!tile && (
          <Box role="radiogroup" sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1 }}>
            {KINDS.map(({ kind: k, icon: Icon, label, hint }) => (
              <Tooltip describeChild key={k} title={t(hint)}>
                <ButtonBase role="radio" aria-checked={kind === k} onClick={() => setKind(k)} sx={{ height: 74, borderRadius: "10px", flexDirection: "column", gap: 0.5, fontWeight: 700, fontSize: "0.85rem", bgcolor: kind === k ? "secondary.main" : "surface.muted", color: kind === k ? "secondary.contrastText" : "text.primary" }}>
                  <Icon />
                  {t(label)}
                </ButtonBase>
              </Tooltip>
            ))}
          </Box>
        )}
        {error && <Typography role="alert" color="error" variant="body2" sx={{ fontWeight: 700 }}>{error}</Typography>}
        <Box sx={{ display: "flex", gap: 1 }}>
          {tile && tile.kind !== "other" && (
            <Tooltip title={t(tile.is_hidden ? "locker.edit.show" : "locker.edit.hide")}>
              <ButtonBase aria-label={t(tile.is_hidden ? "locker.edit.show" : "locker.edit.hide")} disabled={save.isPending} onClick={() => submit({ is_hidden: !tile.is_hidden })} sx={{ ...flat, width: 52, bgcolor: "surface.muted" }}>
                {tile.is_hidden ? <VisibilityOutlinedIcon /> : <VisibilityOffOutlinedIcon />}
              </ButtonBase>
            </Tooltip>
          )}
          <Button color="inherit" onClick={onClose} sx={{ ...flat, flex: 1, bgcolor: "surface.muted" }}>{t("common.cancel")}</Button>
          <Button type="submit" variant="contained" disableElevation disabled={!name.trim() || save.isPending} sx={{ ...flat, flex: 1 }}>{t("common.save")}</Button>
        </Box>
      </Box>
    </Dialog>
  );
}
