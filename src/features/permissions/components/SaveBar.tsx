import { Box, Button, CircularProgress, Paper, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import type { ChangeCount } from "../model";

interface Props {
  changes: ChangeCount;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
  /** set for a short while after a save so the whole save can be taken back */
  onUndo?: (() => void) | null;
  undoing?: boolean;
}

/** Sticky bar: "6 changes · Discard · Save". Nothing is sent until Save. */
export default function SaveBar({ changes, saving, onSave, onDiscard, onUndo, undoing }: Props) {
  const { t } = useTranslation();
  if (!changes.total && !onUndo) return null;
  return (
    <Paper
      role="region"
      aria-live="polite"
      aria-label={t("permissionsPage.saveBar.label")}
      elevation={3}
      sx={{ position: "sticky", bottom: 8, zIndex: 10, mt: 1.5, px: 1.5, py: 1, display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", border: 1, borderColor: "primary.main" }}
    >
      {changes.total > 0 ? (
        <>
          <Typography sx={{ fontSize: 14, fontWeight: 600, flex: 1, minWidth: 140, fontVariantNumeric: "tabular-nums" }}>
            {t("permissionsPage.saveBar.changes", { count: changes.total })}
            <Box component="span" sx={{ fontWeight: 400, color: "text.secondary" }}>
              {" · "}
              {changes.roles > 0 && t("permissionsPage.saveBar.inRoles", { count: changes.roles })}
              {changes.roles > 0 && changes.people > 0 && ", "}
              {changes.people > 0 && t("permissionsPage.saveBar.inPeople", { count: changes.people })}
            </Box>
          </Typography>
          <Button size="small" color="inherit" onClick={onDiscard} disabled={saving}>
            {t("permissionsPage.saveBar.discard")}
          </Button>
          <Button size="small" variant="contained" disableElevation onClick={onSave} disabled={saving} startIcon={saving ? <CircularProgress size={14} color="inherit" /> : undefined}>
            {t("permissionsPage.saveBar.save")}
          </Button>
        </>
      ) : (
        <>
          <Typography sx={{ fontSize: 14, fontWeight: 600, flex: 1 }}>{t("permissionsPage.saveBar.saved")}</Typography>
          <Button size="small" variant="outlined" onClick={onUndo ?? undefined} disabled={undoing}>
            {t("permissionsPage.saveBar.undo")}
          </Button>
        </>
      )}
    </Paper>
  );
}
