import { useFeature } from "@/features/plan/usePlan";
import { useState } from "react";
import { Box, Chip, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Tooltip } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import NightsStayOutlinedIcon from "@mui/icons-material/NightsStayOutlined";
import PaletteOutlinedIcon from "@mui/icons-material/PaletteOutlined";
import VolumeUpOutlinedIcon from "@mui/icons-material/VolumeUpOutlined";
import { useTranslation } from "react-i18next";
import { LOOKS } from "./looks";
import { bell } from "./parts/sound";
import { ORIGINAL, useLookId, useLookStore, useLookSwitch } from "./useLook";

/** In the top bar: one press to the original look, one press back. */
export function LookSwitch() {
  const { t } = useTranslation();
  const { on, press } = useLookSwitch();
  if (!useFeature("settings.festive")) return null;
  const words = t(on ? "season.look.toOriginal" : "season.look.toNight");
  return (
    <Tooltip title={words}>
      <IconButton onClick={press} aria-label={words} data-testid="look-switch" sx={{ width: 40, height: 40 }}>
        {on ? <LightModeOutlinedIcon /> : <NightsStayOutlinedIcon />}
      </IconButton>
    </Tooltip>
  );
}

const row = { display: "flex", alignItems: "center", justifyContent: "space-between" } as const;
const chip = { height: 20, fontWeight: 700, fontSize: "0.66rem" } as const;

/** In the user's menu: choose any look, and turn the sounds on. */
export function LookMenuItems({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const id = useLookId();
  const { sound, setSound, choose } = useLookStore();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  if (!useFeature("settings.festive")) return null;
  const names = [{ id: ORIGINAL, name: "season.look.original" }, ...LOOKS];
  return (
    <>
      <MenuItem onClick={(e) => setAnchor(e.currentTarget)} sx={row}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <ListItemIcon sx={{ minWidth: "auto !important" }}><PaletteOutlinedIcon fontSize="small" /></ListItemIcon>
          <ListItemText>{t("season.look.title")}</ListItemText>
        </Box>
        <Chip label={t(names.find((l) => l.id === id)?.name ?? "season.look.original")} size="small" sx={chip} />
      </MenuItem>
      {id !== ORIGINAL && (
        <MenuItem
          onClick={() => {
            setSound(!sound);
            bell(1047);
          }}
          sx={row}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <ListItemIcon sx={{ minWidth: "auto !important" }}><VolumeUpOutlinedIcon fontSize="small" /></ListItemIcon>
            <ListItemText>{t("season.look.sound")}</ListItemText>
          </Box>
          <Chip label={t(sound ? "season.look.on" : "season.look.off")} size="small" sx={chip} />
        </MenuItem>
      )}
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "top", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        {names.map((look) => (
          <MenuItem
            key={look.id}
            selected={look.id === id}
            onClick={() => {
              setAnchor(null);
              onDone();
              choose(look.id);
            }}
            sx={{ minWidth: 180 }}
          >
            <ListItemIcon>{look.id === id ? <CheckIcon fontSize="small" color="primary" /> : <Box sx={{ width: 20 }} />}</ListItemIcon>
            <ListItemText primary={t(look.name)} />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
