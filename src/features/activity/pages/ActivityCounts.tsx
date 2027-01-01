import type { ComponentType } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useFeature, useLockedScreens } from "@/features/plan/usePlan";
import { isNativePhoneApp } from "@/features/phone-assistant/lib/nativeBridge";
import { ACTIVITY_TYPE_META } from "../constants";
import type { ActivityEventType } from "../types";
import { ActivityTypeIcon } from "../components/ActivityTypeIcon";
import { TodayCounts } from "../components/TodayCounts";

export const ACTIVITY_OR_COUNTS = ["activity", "activity.counts"] as const;
const LOCKED: ActivityEventType[] = ["discount", "refund", "invoice_deleted", "payment_voided", "backdated_bill", "backdated_return", "return", "invoice_reopened"];

/** The whole Activity page, or on a smaller plan today's two numbers with the rest shown locked. */
export function ActivityOrCounts({ full: Full }: { full: ComponentType }) {
  const all = useFeature("activity");
  return all || isNativePhoneApp() ? <Full /> : <ActivityCounts />;
}

function ActivityCounts() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // Only the top admin, and only while the console shows this as a locked example.
  const showLocked = useLockedScreens().some((s) => s.id === "activity");
  return (
    <Box sx={{ maxWidth: 900, mx: "auto", display: "flex", flexDirection: "column", gap: 2.5 }}>
      <Typography variant="h5" component="h1" sx={{ fontWeight: 800 }}>{t("activity.counts.title")}</Typography>
      <TodayCounts />
      {showLocked && (
        <ButtonBase
          focusRipple
          data-testid="activity-locked-rest"
          onClick={() => navigate({ to: "/locked/$screen", params: { screen: "activity" } } as any)}
          sx={{ display: "block", textAlign: "left", position: "relative", borderRadius: 3, overflow: "hidden", "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" } }}
        >
          <Box aria-hidden sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(4, 1fr)" }, gap: 1.25, filter: "blur(2.5px)", opacity: 0.55 }}>
            {LOCKED.map((type) => (
              <Box key={type} sx={{ p: 1.75, borderRadius: 2.5, border: "1px solid", borderColor: "divider", bgcolor: "background.paper" }}>
                <Box sx={{ color: ACTIVITY_TYPE_META[type].color }}><ActivityTypeIcon type={type} fontSize="small" /></Box>
                <Typography sx={{ fontSize: 13, fontWeight: 700 }}>{t(ACTIVITY_TYPE_META[type].labelKey)}</Typography>
                <Box sx={{ mt: 1, height: 18, width: 34, borderRadius: 1, bgcolor: "action.selected" }} />
              </Box>
            ))}
          </Box>
          <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", p: 2 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 2.5, py: 1.5, borderRadius: 3, bgcolor: "background.paper", boxShadow: 6, maxWidth: 420 }}>
              <LockOutlinedIcon sx={{ color: "primary.main" }} />
              <Typography sx={{ fontWeight: 800, fontSize: 15 }}>{t("activity.counts.more")}</Typography>
            </Box>
          </Box>
        </ButtonBase>
      )}
    </Box>
  );
}
