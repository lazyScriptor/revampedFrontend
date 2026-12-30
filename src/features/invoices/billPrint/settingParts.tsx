import type { ReactNode } from "react";
import { Box, ButtonBase, Switch, Tooltip, Typography } from "@mui/material";
import { Icon, type IconName } from "@/components/ui/pictures";

// The pieces the settings pages are made of.

export const FOCUS = { "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: "2px" } } as const;

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box component="section" sx={{ bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: "16px", p: { xs: "14px", sm: "18px" } }}>
      <Typography component="h2" sx={{ fontSize: 17, fontWeight: 800, mb: "12px" }}>{title}</Typography>
      {children}
    </Box>
  );
}

/** One choice out of a few: a picture, a word, and a tick on the chosen one. */
export function Choice({ chosen, onClick, label, hint, children, testId }: { chosen: boolean; onClick: () => void; label: string; hint?: string; children?: ReactNode; testId: string }) {
  return (
    <Tooltip describeChild title={hint ?? ""}>
      <ButtonBase
        focusRipple
        role="radio"
        aria-checked={chosen}
        data-testid={testId}
        onClick={() => !chosen && onClick()}
        sx={{
          position: "relative",
          flex: 1,
          minWidth: 0,
          minHeight: 62,
          p: "10px",
          gap: "8px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          borderRadius: "14px",
          border: "3px solid",
          borderColor: chosen ? "primary.main" : "divider",
          bgcolor: chosen ? "surface.muted" : "transparent",
          fontSize: 16,
          fontWeight: 800,
          ...FOCUS,
        }}
      >
        {children}
        <Box component="span" sx={{ overflowWrap: "anywhere" }}>{label}</Box>
        {chosen && (
          <Box component="span" aria-hidden="true" sx={{ position: "absolute", top: "-11px", right: "-9px", width: 28, height: 28, borderRadius: "50%", bgcolor: "primary.main", color: "primary.contrastText", display: "grid", placeItems: "center" }}>
            <Icon name="ok" size={18} />
          </Box>
        )}
      </ButtonBase>
    </Tooltip>
  );
}

export function OnOff({ icon, label, hint, on, onChange, testId }: { icon: IconName; label: string; hint?: string; on: boolean; onChange: (on: boolean) => void; testId: string }) {
  return (
    <Tooltip describeChild title={hint ?? ""} placement="top-start">
      <Box component="label" sx={{ display: "flex", alignItems: "center", gap: "12px", minHeight: 56, cursor: "pointer", "& + &": { borderTop: "1px solid", borderColor: "divider" } }}>
        <Icon name={icon} size={24} />
        <Box component="span" sx={{ flex: 1, fontSize: 16, fontWeight: 700 }}>{label}</Box>
        <Switch checked={on} onChange={(e) => onChange(e.target.checked)} slotProps={{ input: { "aria-label": label, "data-testid": testId } as any }} />
      </Box>
    </Tooltip>
  );
}
