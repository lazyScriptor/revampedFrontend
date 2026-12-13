import { useEffect, useState } from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, InputLabel, ListSubheader, MenuItem, Select, Stack, TextField } from "@mui/material";
import { useTranslation } from "react-i18next";
import type { MatrixPreset, MatrixRole } from "../types";
import { useLoc } from "./PermissionLabel";

export type StartFrom = { kind: "empty" } | { kind: "preset"; key: string } | { kind: "role"; roleId: number };

interface Props {
  open: boolean;
  onClose: () => void;
  roles: MatrixRole[];
  presets: MatrixPreset[];
  /** e.g. the role being duplicated */
  initialStart?: StartFrom;
  initialName?: string;
  busy: boolean;
  error?: string | null;
  onCreate: (v: { roleName: string; description: string; start: StartFrom }) => void;
}

const encode = (s: StartFrom) => (s.kind === "empty" ? "empty" : s.kind === "preset" ? `preset:${s.key}` : `role:${s.roleId}`);
const decode = (v: string): StartFrom => {
  if (v.startsWith("preset:")) return { kind: "preset", key: v.slice(7) };
  if (v.startsWith("role:")) return { kind: "role", roleId: Number(v.slice(5)) };
  return { kind: "empty" };
};

/** New role or duplicate: a name and a starting point. Presets only fill the draft; nothing is saved by them. */
export default function NewRoleDialog({ open, onClose, roles, presets, initialStart, initialName, busy, error, onCreate }: Props) {
  const { t } = useTranslation();
  const loc = useLoc();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [start, setStart] = useState("empty");

  useEffect(() => {
    if (open) {
      setName(initialName ?? "");
      setDescription("");
      setStart(encode(initialStart ?? { kind: "empty" }));
    }
  }, [open, initialName, initialStart]);

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
      <DialogTitle sx={{ fontSize: 16, fontWeight: 700 }}>{t(initialStart?.kind === "role" ? "permissionsPage.newRole.duplicateTitle" : "permissionsPage.newRole.title")}</DialogTitle>
      <DialogContent>
        <Stack spacing={1.5} sx={{ pt: 0.5 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField size="small" autoFocus required label={t("permissionsPage.newRole.name")} value={name} onChange={(e) => setName(e.target.value)} />
          <TextField size="small" label={t("permissionsPage.newRole.description")} value={description} onChange={(e) => setDescription(e.target.value)} />
          <FormControl size="small">
            <InputLabel id="start-from">{t("permissionsPage.newRole.start")}</InputLabel>
            <Select labelId="start-from" label={t("permissionsPage.newRole.start")} value={start} onChange={(e) => setStart(String(e.target.value))}>
              <MenuItem value="empty">{t("permissionsPage.newRole.empty")}</MenuItem>
              <ListSubheader>{t("permissionsPage.presets")}</ListSubheader>
              {presets.map((p) => (
                <MenuItem key={p.key} value={`preset:${p.key}`}>{loc.pick(p.label_en, p.label_si)}</MenuItem>
              ))}
              <ListSubheader>{t("permissionsPage.newRole.sameAs")}</ListSubheader>
              {roles.map((r) => (
                <MenuItem key={r.role_id} value={`role:${r.role_id}`}>{r.role_name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={busy}>{t("common.cancel")}</Button>
        <Button variant="contained" disableElevation disabled={busy || !name.trim()} onClick={() => onCreate({ roleName: name.trim(), description: description.trim(), start: decode(start) })}>
          {t("permissionsPage.newRole.create")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
