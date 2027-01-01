import { Alert, Box, Button, Chip, Paper, Typography } from "@mui/material";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import RocketLaunchOutlinedIcon from "@mui/icons-material/RocketLaunchOutlined";
import SupportAgentOutlinedIcon from "@mui/icons-material/SupportAgentOutlined";
import { useTranslation } from "react-i18next";

import { useAsk, useRequestUpgrade } from "@/features/ask/api";
import { useAskStore } from "@/features/ask/useAskStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { LockedArt } from "./LockedArt";
import { LockedPreview } from "./LockedPreview";
import type { LockedDef } from "./screens";

const button = { minHeight: 60, borderRadius: 3, fontWeight: 800, textTransform: "none", flexDirection: "column", lineHeight: 1.25 } as const;

export default function LockedScreen({ screen }: { screen: LockedDef }) {
  const { t } = useTranslation();
  const plan = useAuthStore((s) => s.user?.plan);
  const openAsk = useAskStore((s) => s.openAsk);
  const { data } = useAsk();
  const upgrade = useRequestUpgrade();
  const canAsk = plan?.features.ask_geargrid !== false;
  const paid = data?.kinds.map((k) => k.cost).filter((c) => c > 0) ?? [];
  const from = paid.length ? Math.min(...paid) : null;
  const requested = data?.upgrade_pending || upgrade.isSuccess;

  return (
    <Box data-testid={`locked-${screen.id}`} sx={{ position: "relative", display: "grid", alignItems: "start", minHeight: "100%" }}>
      <Box sx={{ gridArea: "1 / 1", minWidth: 0, maxHeight: 640, overflow: "hidden" }}>
        <LockedPreview shape={screen.preview} />
      </Box>
      <Chip label={t("locked.example")} size="small" variant="outlined" sx={{ position: "absolute", top: 8, right: 8, bgcolor: "background.paper", fontWeight: 800 }} />
      <Paper elevation={8} sx={{ gridArea: "1 / 1", justifySelf: "center", mt: { xs: 5, sm: 6 }, mb: 2, width: "100%", maxWidth: 460, borderRadius: 4, p: { xs: 2, sm: 3 }, backgroundImage: "none", position: "relative" }}>
        <LockedArt id={screen.id} />
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 0.5, mt: 1, color: "text.secondary" }}>
          <LockOutlinedIcon sx={{ fontSize: 14 }} />
          <Typography variant="caption" sx={{ fontWeight: 700 }}>{t(screen.name)}</Typography>
        </Box>
        <Typography variant="h5" component="h1" sx={{ fontWeight: 900, textAlign: "center", mt: 0.5, mb: 2 }}>{t(screen.title)}</Typography>
        <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0, display: "flex", flexDirection: "column", gap: 1 }}>
          {screen.points.map((p) => (
            <Box component="li" key={p} sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
              <CheckCircleOutlinedIcon sx={{ color: "primary.main", fontSize: 20, mt: "2px" }} />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{t(p)}</Typography>
            </Box>
          ))}
        </Box>
        <Box sx={{ display: "grid", gridTemplateColumns: canAsk ? { xs: "1fr", sm: "1fr 1fr" } : "1fr", gap: 1, mt: 2.5 }}>
          {canAsk && (
            <Button variant="outlined" startIcon={<SupportAgentOutlinedIcon />} onClick={() => openAsk(screen.id)} sx={{ ...button, color: "text.primary" }}>
              <span>{t("locked.ask")}</span>
              {from !== null && <Box component="span" sx={{ fontSize: 12, fontWeight: 600, color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>{t("locked.askCost", { n: from.toLocaleString() })}</Box>}
            </Button>
          )}
          <Button variant="contained" disableElevation startIcon={<RocketLaunchOutlinedIcon />} disabled={requested || upgrade.isPending} onClick={() => upgrade.mutate({ topic: screen.id, screen: screen.to })} sx={button}>
            <span>{t(requested ? "locked.requested" : plan?.tier === "Enterprise" ? "locked.turnOn" : "locked.upgrade")}</span>
            {!requested && <Box component="span" sx={{ fontSize: 12, fontWeight: 600 }}>{t("locked.freeToAsk")}</Box>}
          </Button>
        </Box>
        {upgrade.isError && <Alert severity="error" sx={{ mt: 1 }}>{(upgrade.error as Error)?.message}</Alert>}
      </Paper>
    </Box>
  );
}
