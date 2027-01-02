import { Box, Chip, ListItemIcon, ListItemText, MenuItem } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useFeature } from "@/features/plan/usePlan";
import { useGeeStore } from "./useGee";

/** In the user's menu: Gee on or off, for this person on this device. */
export function GeeMenuItem() {
  const { t } = useTranslation();
  const { shown, setShown } = useGeeStore();
  if (!useFeature("settings.gee")) return null;
  return (
    <MenuItem role="menuitemcheckbox" aria-checked={shown} onClick={() => setShown(!shown)} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <ListItemIcon sx={{ minWidth: "auto !important" }}>
          <img src="/gee/rest.svg" alt="" width={22} height={20} />
        </ListItemIcon>
        <ListItemText>{t("gee.title")}</ListItemText>
      </Box>
      <Chip label={t(shown ? "season.look.on" : "season.look.off")} size="small" sx={{ height: 20, fontWeight: 700, fontSize: "0.66rem" }} />
    </MenuItem>
  );
}
