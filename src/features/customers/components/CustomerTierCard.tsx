import { useFeature } from "@/features/plan/usePlan";
import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Divider,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
  alpha,
  useTheme,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PushPinOutlinedIcon from "@mui/icons-material/PushPinOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import { useTranslation } from "react-i18next";
import { Can } from "@/components/auth/Can";
import type { CustomerTierFields } from "../api/customerTiers.api";
import {
  useCustomerTierHistory,
  useRemoveCustomerTierOverride,
  useSetCustomerTierOverride,
  useTierSummary,
} from "../hooks/useCustomerTiers";
import { TierBadge } from "./TierBadge";
import { metricText } from "../lib/tierMetric";

interface CustomerTierCardProps {
  customer: Partial<CustomerTierFields> & { customer_id: number };
  onCustomerUpdated?: (updatedCustomer: any) => void;
}

export function CustomerTierCard({ customer, onCustomerUpdated }: CustomerTierCardProps) {
  const { t, i18n } = useTranslation();
  const isSi = String(i18n.language || "").toLowerCase().startsWith("si");
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const [showOverrideForm, setShowOverrideForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [overrideLevel, setOverrideLevel] = useState<number>(
    Number(customer.tier_override_level ?? customer.tier_level ?? 1),
  );
  const [overrideReason, setOverrideReason] = useState<string>(customer.tier_override_reason || "");
  const [overrideUntil, setOverrideUntil] = useState<string>(customer.tier_override_until || "");
  const [formError, setFormError] = useState<string | null>(null);

  const levelsOn = useFeature("customers.levels");
  const { data: summary } = useTierSummary(undefined, Boolean(customer.customer_id));
  const { data: history = [], isLoading: historyLoading } = useCustomerTierHistory(
    customer.customer_id,
    showHistory,
  );

  const setOverrideMutation = useSetCustomerTierOverride();
  const removeOverrideMutation = useRemoveCustomerTierOverride();

  if (!levelsOn || customer.tier_enabled === false || summary?.enabled === false) {
    return null;
  }

  const tierChoices = summary?.tiers || [
    { level: 1, name: "Key" },
    { level: 2, name: "Regular" },
    { level: 3, name: "Occasional" },
    { level: 4, name: "New" },
  ];

  const handleSaveOverride = async () => {
    setFormError(null);
    if (!overrideReason.trim()) {
      setFormError(t("customers.tiers.reasonRequired"));
      return;
    }
    try {
      const updated = await setOverrideMutation.mutateAsync({
        customerId: customer.customer_id,
        level: overrideLevel,
        reason: overrideReason.trim(),
        until: overrideUntil.trim() || null,
      });
      setShowOverrideForm(false);
      onCustomerUpdated?.(updated);
    } catch (err: any) {
      setFormError(err?.response?.data?.message || err?.message || t("common.errorOccurred"));
    }
  };

  const handleRemovePin = async () => {
    setFormError(null);
    try {
      const updated = await removeOverrideMutation.mutateAsync(customer.customer_id);
      setOverrideReason("");
      setOverrideUntil("");
      setShowOverrideForm(false);
      onCustomerUpdated?.(updated);
    } catch (err: any) {
      setFormError(err?.response?.data?.message || err?.message || t("common.errorOccurred"));
    }
  };

  const sinceStr = customer.tier_since
    ? new Date(customer.tier_since).toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : null;

  const progressPct = (() => {
    if (!customer.next_tier || !customer.next_tier.min_amount) return null;
    const paid = Number(customer.tier_metric_value || 0);
    return Math.min(100, Math.max(0, Math.round((paid / customer.next_tier.min_amount) * 100)));
  })();

  const inputBg = isDark ? "#1e293b" : "#ffffff";
  const inputColor = isDark ? "#f8fafc" : "#0f172a";

  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 2.5,
        border: `1px solid ${theme.palette.divider}`,
        bgcolor: isDark ? alpha("#1e293b", 0.55) : "#f8fafc",
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, flexWrap: "wrap" }}>
          <TierBadge customer={customer} size="md" showUnranked disableTooltip />
          <Box>
            <Typography
              variant="body2"
              sx={{ fontWeight: 700, color: theme.palette.text.primary, fontVariantNumeric: "tabular-nums" }}
            >
              {customer.tier_metric_value != null
                ? `${metricText(t, customer.tier_metric, customer.tier_metric_value)} (${customer.tier_metric === "points" ? t("customers.badge.visits", { count: Number(customer.tier_bill_count || 0) }) : `${Number(customer.tier_bill_count || 0)} ${t("customers.tiers.billsWord")}`})`
                : t("customers.tiers.unrankedHint")}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
              {sinceStr ? `${t("customers.tiers.sinceDate", { date: sinceStr })} · ` : ""}
              {t("customers.tiers.lastNDays", { days: customer.tier_window_days ?? 180 })}
            </Typography>
          </Box>
        </Box>

        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Button
            size="small"
            variant="text"
            startIcon={<HistoryOutlinedIcon fontSize="small" />}
            onClick={() => setShowHistory((v) => !v)}
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            {t("customers.tiers.historyButton")}
          </Button>
          <Can perform="customer:tier_override">
            <Button
              size="small"
              variant="outlined"
              startIcon={<EditOutlinedIcon fontSize="small" />}
              onClick={() => setShowOverrideForm((v) => !v)}
              sx={{ textTransform: "none", fontWeight: 600 }}
            >
              {customer.tier_pinned ? t("customers.tiers.editPin") : t("customers.tiers.setTierManually")}
            </Button>
          </Can>
        </Stack>
      </Box>

      {customer.tier_pinned && (
        <Box
          sx={{
            mt: 1.25,
            p: 1,
            borderRadius: 1.5,
            bgcolor: alpha(theme.palette.warning.main, isDark ? 0.14 : 0.1),
            border: `1px solid ${alpha(theme.palette.warning.main, 0.35)}`,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
          }}
        >
          <Typography variant="caption" sx={{ color: theme.palette.text.primary, fontWeight: 600 }}>
            <PushPinOutlinedIcon sx={{ fontSize: 13, mr: 0.5, verticalAlign: "text-bottom" }} />
            {t("customers.tiers.overrideReasonLine", {
              reason: customer.tier_override_reason || t("customers.tiers.manualOverride"),
              auto: customer.tier_auto_name || "-",
            })}
            {customer.tier_override_until
              ? ` · ${t("customers.tiers.untilDate", { date: customer.tier_override_until })}`
              : ""}
          </Typography>
          <Can perform="customer:tier_override">
            <Button
              size="small"
              color="warning"
              onClick={handleRemovePin}
              disabled={removeOverrideMutation.isPending}
              sx={{ textTransform: "none", fontWeight: 700, py: 0 }}
            >
              {t("customers.tiers.removePin")}
            </Button>
          </Can>
        </Box>
      )}

      {!customer.tier_pinned && customer.next_tier && customer.next_tier.amount_needed > 0 && progressPct !== null && (
        <Box sx={{ mt: 1.25 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
              {t("customers.tiers.moreToNextTier", {
                amount: `LKR ${Math.round(customer.next_tier.amount_needed).toLocaleString()}`,
                tier: (isSi ? customer.next_tier.name_si : customer.next_tier.name_en) || customer.next_tier.name,
              })}
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
              {progressPct}%
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={progressPct}
            sx={{ height: 6, borderRadius: 3 }}
          />
        </Box>
      )}

      <Collapse in={showOverrideForm}>
        <Divider sx={{ my: 1.5 }} />
        <Stack spacing={1.5}>
          {formError && <Alert severity="error">{formError}</Alert>}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
            <TextField
              select
              size="small"
              label={t("customers.tiers.selectTier")}
              value={overrideLevel}
              onChange={(e) => setOverrideLevel(Number(e.target.value))}
              sx={{
                minWidth: 160,
                "& .MuiInputBase-root": { bgcolor: inputBg, color: inputColor },
              }}
            >
              {tierChoices.map((opt) => (
                <MenuItem key={opt.level} value={opt.level}>
                  {opt.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              size="small"
              type="date"
              label={t("customers.tiers.pinUntilOptional")}
              value={overrideUntil}
              onChange={(e) => setOverrideUntil(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{
                minWidth: 165,
                "& .MuiInputBase-root": { bgcolor: inputBg, color: inputColor },
              }}
            />
          </Stack>
          <TextField
            size="small"
            fullWidth
            label={t("customers.tiers.pinReason")}
            placeholder={t("customers.tiers.pinReasonPlaceholder")}
            value={overrideReason}
            onChange={(e) => setOverrideReason(e.target.value)}
            sx={{
              "& .MuiInputBase-root": { bgcolor: inputBg, color: inputColor },
            }}
          />
          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
            <Button
              size="small"
              onClick={() => setShowOverrideForm(false)}
              sx={{ textTransform: "none" }}
            >
              {t("common.cancel")}
            </Button>
            <Button
              size="small"
              variant="contained"
              disableElevation
              onClick={handleSaveOverride}
              disabled={setOverrideMutation.isPending}
              sx={{ textTransform: "none", fontWeight: 700 }}
            >
              {setOverrideMutation.isPending ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                t("customers.tiers.savePin")
              )}
            </Button>
          </Box>
        </Stack>
      </Collapse>

      <Collapse in={showHistory}>
        <Divider sx={{ my: 1.5 }} />
        <Typography variant="caption" sx={{ fontWeight: 700, display: "block", mb: 0.75 }} color="text.secondary">
          {t("customers.tiers.recentChanges")}
        </Typography>
        {historyLoading ? (
          <CircularProgress size={18} />
        ) : history.length === 0 ? (
          <Typography variant="caption" color="text.secondary">
            {t("customers.tiers.noHistoryYet")}
          </Typography>
        ) : (
          <Stack spacing={0.75}>
            {history.slice(0, 8).map((item) => (
              <Box
                key={item.history_id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 1,
                  fontSize: "0.75rem",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, flexWrap: "wrap" }}>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </Typography>
                  <Typography variant="caption" sx={{ fontWeight: 700 }}>
                    {item.from_name || t("customers.tiers.unrankedShort")} → {item.to_name || item.to_level}
                  </Typography>
                  <Chip size="small" label={item.reason} variant="outlined" sx={{ height: 18, fontSize: "0.64rem" }} />
                </Box>
                {item.metric_value != null && (
                  <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
                    {metricText(t, customer.tier_metric, item.metric_value)}
                  </Typography>
                )}
              </Box>
            ))}
          </Stack>
        )}
      </Collapse>
    </Box>
  );
}
