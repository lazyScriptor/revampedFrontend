import { useState, type ReactNode } from "react";
import { Box, Button, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import VolumeOffOutlinedIcon from "@mui/icons-material/VolumeOffOutlined";
import VolumeUpOutlinedIcon from "@mui/icons-material/VolumeUpOutlined";
import { useTranslation } from "react-i18next";
import { LOOKS } from "../looks";
import { bell } from "../parts/sound";
import { useLook, useLookStore } from "../useLook";
import { LoadLorry, PopBalls, WipeWindow } from "./games";

/** Three small games for a quiet minute. Nothing opens this page by itself, and nothing is saved. */
export default function BreakPage() {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const look = useLook() ?? LOOKS[LOOKS.length - 1];
  const { sound, setSound } = useLookStore();
  const [rounds, setRounds] = useState({ wipe: 0, pop: 0, catch: 0 });

  const game = (key: keyof typeof rounds, how: string, again: string, play: ReactNode) => (
    <Box sx={{ display: "flex", flexDirection: "column", p: "14px", borderRadius: "18px", bgcolor: "background.paper", border: "1px solid", borderColor: "divider" }}>
      <Typography component="h2" sx={{ fontSize: 17, fontWeight: 800 }}>{t(`season.break.${key}`)}</Typography>
      <Typography sx={{ fontSize: 14, color: "text.secondary", mb: "10px", flex: 1 }}>{t(how)}</Typography>
      <Box sx={{ position: "relative", height: 300, borderRadius: "14px", overflow: "hidden", background: `linear-gradient(${look.sky.join(", ")})` }}>{play}</Box>
      <Button variant="outlined" onClick={() => setRounds((r) => ({ ...r, [key]: r[key] + 1 }))} sx={{ mt: "10px", minHeight: 44, borderRadius: "22px" }}>{t(again)}</Button>
    </Box>
  );

  return (
    <Box data-testid="break-page">
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", mb: "14px", p: "8px 8px 8px 14px", borderRadius: "14px", bgcolor: "background.paper", border: "1px solid", borderColor: "divider" }}>
        <Typography component="h1" sx={{ fontSize: 20, fontWeight: 800 }}>{t("season.break.title")}</Typography>
        <Button
          variant="outlined"
          aria-pressed={sound}
          startIcon={sound ? <VolumeUpOutlinedIcon /> : <VolumeOffOutlinedIcon />}
          onClick={() => {
            setSound(!sound);
            bell(1047);
          }}
          sx={{ minHeight: 44, borderRadius: "22px", bgcolor: "background.paper", whiteSpace: "nowrap" }}
        >
          {t("season.look.sound")}: {t(sound ? "season.look.on" : "season.look.off")}
        </Button>
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(3, minmax(0, 1fr))" }, gap: "18px", pb: 4 }}>
        {game("wipe", "season.break.wipeHow", "season.break.wipeAgain", <WipeWindow look={look} round={rounds.wipe} />)}
        {game("pop", "season.break.popHow", "season.break.popAgain", <PopBalls look={look} round={rounds.pop} />)}
        {game("catch", "season.break.catchHow", "season.break.start", <LoadLorry look={look} brand={palette.primary.main} round={rounds.catch} />)}
      </Box>
    </Box>
  );
}
