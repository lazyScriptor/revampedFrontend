import { TONE } from "@/app/tones";
import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import { Icon, type IconName } from "@/components/ui/pictures";

export const GREEN = TONE.good;
export const RED = TONE.bad;
export const WARN = TONE.warn;
/** Dot colour for machines that are outside (not the shop's brand colour). */
export const AMBER = "#F59E0B";
export const rs = (n: number) => (Math.round(n * 100) / 100).toLocaleString("en-LK");

export const Section = ({ icon, title, children, order }: { icon: IconName; title: string; children: ReactNode; order?: number }) => (
  <Box component="section" sx={{ display: "flex", flexDirection: "column", gap: "10px", order, minWidth: 0 }}>
    <Typography component="h3" sx={{ display: "flex", alignItems: "center", gap: 1, fontSize: 16, fontWeight: 800 }}>
      <Icon name={icon} size={20} />
      {title}
    </Typography>
    {children}
  </Box>
);

/** Small grey line of the facts that are known; nothing at all when none are. */
export const Meta = ({ parts }: { parts: (ReactNode | false | null | undefined)[] }) => {
  const shown = parts.filter(Boolean);
  if (shown.length === 0) return null;
  return (
    <Typography component="div" sx={{ fontSize: 13, color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>
      {shown.map((p, i) => (
        <span key={i}>
          {i > 0 && " · "}
          {p}
        </span>
      ))}
    </Typography>
  );
};

export const TONES = {
  out: { bgcolor: "var(--gg-warn-soft, #FEF0CC)", color: WARN },
  late: { bgcolor: "var(--gg-bad-soft, #FBE0DD)", color: RED },
  back: { bgcolor: "var(--gg-good-soft, #D8F3E6)", color: GREEN },
  plain: { bgcolor: "surface.muted", color: "text.primary" },
};

export const Tag = ({ tone, icon, children }: { tone: keyof typeof TONES; icon?: IconName; children: ReactNode }) => (
  <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: "6px", borderRadius: "9px", px: "10px", py: "5px", fontWeight: 800, fontSize: 14, whiteSpace: "nowrap", flexShrink: 0, ...TONES[tone] }}>
    {icon && <Icon name={icon} size={19} />}
    {children}
  </Box>
);

export const CARD = { border: "1px solid", borderColor: "divider", borderRadius: "14px", p: "12px" } as const;
