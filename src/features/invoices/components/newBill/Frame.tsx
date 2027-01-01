import { useFeature } from "@/features/plan/usePlan";
import { Box, ButtonBase } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "@/components/ui/pictures";
import { focusRing, NUM } from "./shared";

export type PosMode = "dispatch" | "manage" | "settle";

const TABS: { mode: PosMode; icon: IconName; label: string; testId?: string }[] = [
  { mode: "dispatch", icon: "plus", label: "invoices.newBill.newBill" },
  { mode: "manage", icon: "list", label: "invoices.newBill.bills" },
  { mode: "settle", icon: "hand", label: "invoices.newBill.settle", testId: "invoices-mode-settle" },
];

/** New bill · Bills · Settle. */
export function ModeTabs({ mode, onChange }: { mode: PosMode; onChange: (mode: PosMode) => void }) {
  const { t } = useTranslation();
  const settleOn = useFeature("invoices.settle");
  return (
    <Box role="tablist" sx={{ display: "flex", alignSelf: { xs: "stretch", sm: "flex-start" }, flexShrink: 0, gap: "4px", p: "4px", borderRadius: "12px", bgcolor: "surface.muted" }}>
      {TABS.filter((tab) => tab.mode !== "settle" || settleOn).map((tab) => (
        <ButtonBase
          key={tab.mode}
          role="tab"
          aria-selected={mode === tab.mode}
          data-testid={tab.testId}
          focusRipple
          onClick={() => onChange(tab.mode)}
          sx={{
            flex: { xs: 1, sm: "0 0 auto" },
            minWidth: 0,
            display: "flex",
            justifyContent: "center",
            gap: { xs: "7px", sm: "10px" },
            height: 48,
            px: { xs: "6px", sm: "18px" },
            borderRadius: "9px",
            fontWeight: 800,
            fontSize: { xs: 14, sm: 15 },
            bgcolor: mode === tab.mode ? "secondary.main" : "transparent",
            color: mode === tab.mode ? "secondary.contrastText" : "text.secondary",
            ...focusRing,
          }}
        >
          <Icon name={tab.icon} size={22} />
          {t(tab.label)}
        </ButtonBase>
      ))}
    </Box>
  );
}

/** The three columns on a phone: picture, word, and a tick or a count. */
export function PaneNav({ value, onChange, items }: { value: number; onChange: (i: number) => void; items: { icon: IconName; label: string; badge: string | number }[] }) {
  return (
    <Box component="nav" sx={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", flexShrink: 0, borderTop: "1px solid", borderColor: "divider", bgcolor: "background.paper", pb: "env(safe-area-inset-bottom, 0px)" }}>
      {items.map((item, i) => (
        <ButtonBase
          key={item.label}
          aria-current={value === i ? "page" : undefined}
          focusRipple
          onClick={() => onChange(i)}
          sx={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            gap: "2px",
            height: 62,
            fontWeight: 700,
            fontSize: 13,
            color: value === i ? "text.primary" : "text.secondary",
            boxShadow: (theme) => (value === i ? `inset 0 4px ${theme.palette.primary.main}` : "none"),
            ...focusRing,
          }}
        >
          <Icon name={item.icon} size={24} />
          {item.label}
          {item.badge !== "" && (
            <Box component="span" data-testid={`pane-badge-${i}`} sx={{ position: "absolute", top: 6, left: "calc(50% + 10px)", minWidth: 19, height: 19, px: "5px", borderRadius: "10px", bgcolor: "#047857", color: "#fff", fontWeight: 800, fontSize: 12, lineHeight: "19px", ...NUM }}>
              {item.badge}
            </Box>
          )}
        </ButtonBase>
      ))}
    </Box>
  );
}
