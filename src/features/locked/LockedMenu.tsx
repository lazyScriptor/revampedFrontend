// The locked screens, together at the bottom of the menu. Quiet: no colours, badges or popups.
import { Box, Divider, ListItemButton, ListItemIcon, ListItemText, Tooltip, Typography } from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { LockedDef } from "./screens";

export function LockedMenu({ screens, open, onPick }: { screens: LockedDef[]; open: boolean; onPick: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const path = useLocation({ select: (l) => l.pathname });
  if (!screens.length) return null;
  return (
    <Box data-testid="locked-menu" sx={{ mt: 1 }}>
      <Divider sx={{ mb: 1 }} />
      {open && (
        <Typography variant="caption" sx={{ display: "block", px: 2.5, pb: 0.5, color: "text.secondary", fontWeight: 700 }}>
          {t("locked.section")}
        </Typography>
      )}
      {screens.map((s) => (
        <Tooltip key={s.id} title={open ? "" : t(s.name)} placement="right">
          <ListItemButton
            selected={path === `/locked/${s.id}`}
            onClick={() => {
              navigate({ to: "/locked/$screen", params: { screen: s.id } });
              onPick();
            }}
            aria-label={t("locked.menuLabel", { screen: t(s.name) })}
            sx={{ minHeight: 40, px: 2.5, borderRadius: 2, color: "text.secondary", justifyContent: open ? "initial" : "center" }}
          >
            <ListItemIcon sx={{ minWidth: 0, mr: open ? 2 : 0, color: "inherit" }}>
              <LockOutlinedIcon sx={{ fontSize: 18 }} />
            </ListItemIcon>
            {open && <ListItemText primary={t(s.name)} slotProps={{ primary: { sx: { fontSize: "0.875rem", fontWeight: 500 } } }} />}
          </ListItemButton>
        </Tooltip>
      ))}
    </Box>
  );
}
