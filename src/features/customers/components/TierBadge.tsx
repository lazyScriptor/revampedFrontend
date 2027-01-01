import { useFeature } from "@/features/plan/usePlan";
import { Box, Chip, Stack, Tooltip, Typography, alpha, useTheme } from "@mui/material";
import StarOutlinedIcon from "@mui/icons-material/StarOutlined";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import SpaOutlinedIcon from "@mui/icons-material/SpaOutlined";
import EmojiEventsOutlinedIcon from "@mui/icons-material/EmojiEventsOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import BoltOutlinedIcon from "@mui/icons-material/BoltOutlined";
import PushPinOutlinedIcon from "@mui/icons-material/PushPinOutlined";
import { useTranslation } from "react-i18next";
import RepeatOutlinedIcon from "@mui/icons-material/RepeatOutlined";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import { metricText } from "../lib/tierMetric";
import type { CustomerTierFields } from "../api/customerTiers.api";

export type TierPlacement = "pos" | "customer_list" | "invoices" | "call_popup" | "reports" | "dashboard";

export interface TierBadgeProps {
  customer?: Partial<CustomerTierFields> | null;
  tierLevel?: number | null;
  tierName?: string | null;
  tierColor?: string | null;
  tierIcon?: string | null;
  pinned?: boolean;
  size?: "sm" | "md";
  placement?: TierPlacement;
  showUnranked?: boolean;
  disableTooltip?: boolean;
}

const renderTierIcon = (icon: string | null | undefined, px: number) => {
  const sx = { fontSize: `${px}px !important` };
  switch (icon) {
    case "star":
      return <StarOutlinedIcon sx={sx} />;
    case "check":
      return <CheckCircleOutlinedIcon sx={sx} />;
    case "seed":
      return <SpaOutlinedIcon sx={sx} />;
    case "crown":
      return <EmojiEventsOutlinedIcon sx={sx} />;
    case "shield":
      return <ShieldOutlinedIcon sx={sx} />;
    case "repeat":
      return <RepeatOutlinedIcon sx={sx} />;
    case "user":
      return <PersonOutlinedIcon sx={sx} />;
    case "bolt":
      return <BoltOutlinedIcon sx={sx} />;
    default:
      return <FiberManualRecordIcon sx={sx} />;
  }
};

export const useTierChipColors = (colorToken: string | null | undefined) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  switch (colorToken) {
    case "amber":
      return {
        bg: alpha(theme.palette.primary.main, isDark ? 0.22 : 0.14),
        fg: isDark ? theme.palette.primary.light : "#92400e",
        border: alpha(theme.palette.primary.main, isDark ? 0.5 : 0.45),
      };
    case "warning":
      return {
        bg: alpha(theme.palette.warning.main, isDark ? 0.2 : 0.14),
        fg: isDark ? "#fcd34d" : "#92400e",
        border: alpha(theme.palette.warning.main, isDark ? 0.45 : 0.42),
      };
    case "brand":
      return {
        bg: alpha(theme.palette.primary.main, isDark ? 0.2 : 0.12),
        fg: isDark ? theme.palette.primary.light : "#78350f",
        border: alpha(theme.palette.primary.main, isDark ? 0.45 : 0.35),
      };
    case "info":
      return {
        bg: alpha(theme.palette.info.main, isDark ? 0.2 : 0.12),
        fg: isDark ? "#7dd3fc" : "#0369a1",
        border: alpha(theme.palette.info.main, isDark ? 0.45 : 0.35),
      };
    case "success":
      return {
        bg: alpha(theme.palette.success.main, isDark ? 0.2 : 0.12),
        fg: isDark ? "#6ee7b7" : "#047857",
        border: alpha(theme.palette.success.main, isDark ? 0.45 : 0.35),
      };
    case "danger":
      return {
        bg: alpha(theme.palette.error.main, isDark ? 0.22 : 0.12),
        fg: isDark ? "#fca5a5" : "#b91c1c",
        border: alpha(theme.palette.error.main, isDark ? 0.45 : 0.35),
      };
    default:
      return {
        bg: isDark ? alpha(theme.palette.text.secondary, 0.16) : "#f1f5f9",
        fg: isDark ? "#cbd5e1" : "#334155",
        border: isDark ? alpha(theme.palette.text.secondary, 0.35) : "#cbd5e1",
      };
  }
};

export function TierBadge({
  customer,
  tierLevel,
  tierName,
  tierColor,
  tierIcon,
  pinned,
  size = "sm",
  placement,
  showUnranked = false,
  disableTooltip = false,
}: TierBadgeProps) {
  const { t, i18n } = useTranslation();
  const isSi = String(i18n.language || "").toLowerCase().startsWith("si");

  const levelsOn = useFeature("customers.levels");
  const level = tierLevel ?? customer?.tier_level ?? null;
  const palette = useTierChipColors(level == null ? "neutral" : (tierColor ?? customer?.tier_color ?? "neutral"));

  if (!levelsOn || customer?.tier_enabled === false) {
    return null;
  }
  if (placement && customer?.tier_show_on && customer.tier_show_on[placement] === false) {
    return null;
  }

  const resolvedName =
    tierName ??
    (isSi && customer?.tier_name_si ? customer.tier_name_si : customer?.tier_name) ??
    (level != null ? t("customers.tiers.tierLevelFallback", { level }) : null);
  const icon = tierIcon ?? customer?.tier_icon ?? "dot";
  const isPinned = Boolean(pinned ?? customer?.tier_pinned);

  if (level == null || !resolvedName) {
    if (!showUnranked) return null;
    return (
      <Chip
        size="small"
        label={t("customers.tiers.unrankedShort")}
        variant="outlined"
        sx={{
          height: size === "sm" ? 20 : 24,
          fontSize: size === "sm" ? "0.68rem" : "0.75rem",
          fontWeight: 600,
          color: palette.fg,
          borderColor: palette.border,
          bgcolor: "transparent",
        }}
      />
    );
  }

  const iconPx = size === "sm" ? 13 : 15;
  const chip = (
    <Chip
      size="small"
      icon={renderTierIcon(icon, iconPx)}
      label={
        <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.4 }}>
          <span>{resolvedName}</span>
          {isPinned && (
            <PushPinOutlinedIcon
              sx={{ fontSize: size === "sm" ? 11 : 13, opacity: 0.9 }}
              aria-label={t("customers.tiers.pinnedBadge")}
            />
          )}
        </Box>
      }
      sx={{
        height: size === "sm" ? 21 : 26,
        fontSize: size === "sm" ? "0.7rem" : "0.78rem",
        fontWeight: 700,
        letterSpacing: "0.01em",
        bgcolor: palette.bg,
        color: palette.fg,
        border: `1px solid ${palette.border}`,
        "& .MuiChip-icon": { color: palette.fg, ml: "5px", mr: "-2px" },
        "& .MuiChip-label": { px: size === "sm" ? "7px" : "9px" },
        maxWidth: "100%",
      }}
    />
  );

  if (disableTooltip) return chip;

  const hasDetails =
    customer?.tier_metric_value != null ||
    customer?.tier_since != null ||
    customer?.tier_override_reason != null ||
    customer?.next_tier != null;

  if (!hasDetails) return chip;

  const byPoints = customer?.tier_metric === "points";
  const metricLabel =
    customer?.tier_metric === "billed"
      ? t("customers.tiers.metricBilledShort")
      : t("customers.tiers.metricPaidShort");
  const windowDays = customer?.tier_window_days ?? 180;
  const sinceStr = customer?.tier_since
    ? new Date(customer.tier_since).toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : null;

  const tooltipContent = (
    <Stack spacing={0.4} sx={{ fontVariantNumeric: "tabular-nums", p: 0.25, maxWidth: 260 }}>
      <Typography variant="caption" sx={{ fontWeight: 700, color: "inherit" }}>
        {resolvedName}
        {isPinned ? ` (${t("customers.tiers.pinnedLabel")})` : ""}
      </Typography>
      {customer?.tier_metric_value != null && (
        <Typography variant="caption" sx={{ opacity: 0.92, fontVariantNumeric: "tabular-nums", color: "inherit" }}>
          {byPoints ? t("customers.badge.points", { count: Math.round(Number(customer.tier_metric_value || 0)), days: windowDays }) : t("customers.tiers.tooltipMetricLine", {
            amount: `LKR ${Math.round(Number(customer.tier_metric_value || 0)).toLocaleString()}`,
            metric: metricLabel,
            bills: Number(customer.tier_bill_count || 0),
            days: windowDays,
          })}
        </Typography>
      )}
      {sinceStr && (
        <Typography variant="caption" sx={{ opacity: 0.85, color: "inherit" }}>
          {t("customers.tiers.sinceDate", { date: sinceStr })}
        </Typography>
      )}
      {isPinned && (
        <Typography variant="caption" sx={{ opacity: 0.92, color: "inherit" }}>
          {t("customers.tiers.overrideReasonLine", {
            reason: customer?.tier_override_reason || t("customers.tiers.manualOverride"),
            auto: customer?.tier_auto_name || "-",
          })}
        </Typography>
      )}
      {!isPinned && customer?.next_tier && customer.next_tier.amount_needed > 0 && (
        <Typography variant="caption" sx={{ opacity: 0.9, color: "inherit", fontVariantNumeric: "tabular-nums" }}>
          {t("customers.tiers.moreToNextTier", {
            amount: metricText(t, customer.tier_metric, customer.next_tier.amount_needed),
            tier: (isSi ? customer.next_tier.name_si : customer.next_tier.name_en) || customer.next_tier.name,
          })}
        </Typography>
      )}
    </Stack>
  );

  return (
    <Tooltip title={tooltipContent} arrow slotProps={{ popper: { sx: { zIndex: 1600 } } }}>
      <Box component="span" sx={{ display: "inline-flex" }}>
        {chip}
      </Box>
    </Tooltip>
  );
}
