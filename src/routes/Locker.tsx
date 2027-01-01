import { useRef, useState } from "react";
import { Alert, Box, Button, ButtonBase, CircularProgress, Tooltip, Typography } from "@mui/material";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import GridViewIcon from "@mui/icons-material/GridView";
import HistoryIcon from "@mui/icons-material/History";
import LockOpenOutlinedIcon from "@mui/icons-material/LockOpenOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

import { useAuthStore } from "@/stores/useAuthStore";
import { useLockerStatus } from "@/features/locker/hooks/useLocker";
import { DrawerArt } from "@/features/locker/components/art";
import { CashScreen } from "@/features/locker/components/CashScreen";
import { CloseDayDialog } from "@/features/locker/components/CloseDayDialog";
import { LockerHistory } from "@/features/locker/components/LockerHistory";
import { LockerToday } from "@/features/locker/components/LockerToday";
import { OpeningDialog } from "@/features/locker/components/OpeningDialog";
import { StartLockerPanel } from "@/features/locker/components/StartLockerPanel";
import { money } from "@/features/locker/lib/locker";
import { tk } from "@/i18n/marker";

import { LOCKER_TABS, type LockerTab } from "@/app/routeTabs";

export { LOCKER_TABS, type LockerTab };

const TABS = {
  today: { icon: GridViewIcon, label: tk("locker.tabCash") },
  list: { icon: FormatListBulletedIcon, label: tk("locker.tabToday") },
  history: { icon: HistoryIcon, label: tk("locker.tabHistory") },
} as const;

const square = { width: 46, height: 46, borderRadius: "10px", flexShrink: 0 } as const;

// Cash locker: the shop's one cash drawer. Float + cash advances for open invoices stay;
// everything else goes home each evening.
export default function LockerRoute() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { tab?: LockerTab };
  const canManage = useAuthStore((s) => s.hasPermission("locker:manage"));
  const { data: status, isLoading, isError, error } = useLockerStatus();
  const drawer = useRef<HTMLDivElement>(null);
  const [counting, setCounting] = useState<"open" | "close" | null>(null);
  const [editing, setEditing] = useState(false);

  const tabs = LOCKER_TABS.filter((x) => x !== "history" || canManage);
  const tab: LockerTab = search.tab && tabs.includes(search.tab) ? search.tab : "today";
  const opening = !!status?.needs_opening;

  // A failed background refresh keeps the last numbers on screen.
  if (!status) {
    return isLoading || !isError ? (
      <Box sx={{ display: "flex", justifyContent: "center", p: 6 }}>
        <CircularProgress />
      </Box>
    ) : (
      <Alert severity="error">{(error as any)?.message || t("locker.errors.loadFailed")}</Alert>
    );
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, pb: 4, maxWidth: 1240 }}>
      <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
        <Tooltip describeChild title={status.started && !status.blind ? t("locker.drawerShouldHave") : ""}>
          <Box ref={drawer} sx={{ display: "flex", alignItems: "center", gap: 1.25, mr: "auto" }}>
            <DrawerArt size={46} />
            <Typography component="h1" sx={{ fontWeight: 800, fontSize: status.started && !status.blind ? { xs: "1.7rem", md: "2rem" } : "1.3rem", lineHeight: 1.1, letterSpacing: "-0.02em", color: (status.expected_now ?? 0) < 0 ? "error.main" : undefined, fontVariantNumeric: "tabular-nums" }}>
              {!status.started ? t("locker.start.title") : status.blind ? t("locker.title") : money(status.expected_now)}
            </Typography>
          </Box>
        </Tooltip>
        {status.started && (
          <>
            <Button variant="contained" disableElevation startIcon={opening ? <LockOpenOutlinedIcon /> : <LockOutlinedIcon />} onClick={() => setCounting(opening ? "open" : "close")} sx={{ height: 46, borderRadius: "10px", px: 2, fontWeight: 800 }}>
              {t(opening ? "locker.openDay" : "locker.closeDay")}
            </Button>
            <Box sx={{ display: "flex", gap: 1, width: { xs: "100%", sm: "auto" } }}>
              <Box role="tablist" aria-label={t("locker.title")} sx={{ display: "flex", flex: { xs: 1, sm: "none" }, bgcolor: "surface.sunken", borderRadius: "10px", overflow: "hidden" }}>
                {tabs.map((x) => {
                  const { icon: Icon, label } = TABS[x];
                  return (
                    <Tooltip key={x} title={t(label)}>
                      <ButtonBase role="tab" aria-selected={tab === x} aria-label={t(label)} onClick={() => { setEditing(false); navigate({ to: "/locker", search: { tab: x } as any }); }} sx={{ height: 46, flex: { xs: 1, sm: "none" }, width: { sm: 56 }, borderRadius: "10px", bgcolor: tab === x ? "secondary.main" : "transparent", color: tab === x ? "secondary.contrastText" : "text.secondary" }}>
                        <Icon />
                      </ButtonBase>
                    </Tooltip>
                  );
                })}
              </Box>
              {canManage && tab === "today" && (
                <Tooltip title={t("locker.edit.hint")}>
                  <ButtonBase aria-label={t("locker.edit.hint")} aria-pressed={editing} onClick={() => setEditing((e) => !e)} sx={{ ...square, border: "1px solid", borderColor: "divider", bgcolor: editing ? "primary.main" : "background.paper", color: editing ? "primary.contrastText" : "text.secondary" }}>
                    <EditOutlinedIcon />
                  </ButtonBase>
                </Tooltip>
              )}
            </Box>
          </>
        )}
      </Box>

      {!status.started ? (
        canManage ? <StartLockerPanel /> : <Alert severity="info">{t("locker.notStartedStaff")}</Alert>
      ) : tab === "today" ? (
        <CashScreen status={status} editing={editing} canManage={canManage} drawerRef={drawer} />
      ) : tab === "list" ? (
        <LockerToday status={status} />
      ) : (
        <LockerHistory float={status.float} />
      )}

      <OpeningDialog open={counting === "open"} status={status} onClose={() => setCounting(null)} />
      <CloseDayDialog open={counting === "close"} status={status} onClose={() => setCounting(null)} />
    </Box>
  );
}
