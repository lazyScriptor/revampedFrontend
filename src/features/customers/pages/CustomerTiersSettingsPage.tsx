import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControlLabel,
  IconButton,
  LinearProgress,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
  alpha,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import ExpandMoreOutlinedIcon from "@mui/icons-material/ExpandMoreOutlined";
import ExpandLessOutlinedIcon from "@mui/icons-material/ExpandLessOutlined";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { getBulkJob } from "@/features/data-arena/api/bulkJobs.api";
import type {
  TierColorToken,
  TierDefinition,
  TierIconToken,
  TierPreviewResponse,
  TierSettings,
  TierSettingsHistoryEntry,
} from "../api/customerTiers.api";
import {
  useApplyTierSuggestion,
  useDismissTierSuggestion,
  usePreviewTierSettings,
  useRevertTierSettings,
  useTierSettings,
  useUpdateTierSettings,
} from "../hooks/useCustomerTiers";
import {
  WINDOW_OPTIONS,
  MAX_TIERS,
  addTier,
  removeTier,
  sameSettings,
  validateTierDraft,
} from "../lib/tierDraft";
import { TierBadge, useTierChipColors } from "../components/TierBadge";
import { metricText } from "../lib/tierMetric";

const COLORS: TierColorToken[] = ["amber", "brand", "success", "info", "warning", "danger", "neutral"];
const ICONS: TierIconToken[] = ["star", "check", "dot", "seed", "crown", "shield", "bolt", "repeat", "user"];
const num = { fontVariantNumeric: "tabular-nums" } as const;

/** Reads the chip colour for a tier token so bars match the badges. */
function TierBar({ color, pct }: { color: string; pct: number }) {
  const palette = useTierChipColors(color);
  return (
    <Box sx={{ height: 8, borderRadius: 4, bgcolor: palette.bg, overflow: "hidden", border: `1px solid ${palette.border}` }}>
      <Box sx={{ height: "100%", width: `${Math.max(1, Math.min(100, pct))}%`, bgcolor: palette.fg, opacity: 0.85 }} />
    </Box>
  );
}

function RecalcProgress({ jobId, onDone }: { jobId: number; onDone: () => void }) {
  const { t } = useTranslation();
  const doneRef = useRef(false);
  const { data: job } = useQuery({
    queryKey: ["bulk-job", jobId, "tiers"],
    queryFn: () => getBulkJob(jobId),
    refetchInterval: (q) => {
      const st = (q.state.data as any)?.status;
      return st === "completed" || st === "failed" || st === "cancelled" ? false : 1200;
    },
  });
  const finished = job?.status === "completed" || job?.status === "failed" || job?.status === "cancelled";
  useEffect(() => {
    if (finished && !doneRef.current) {
      doneRef.current = true;
      onDone();
    }
  }, [finished, onDone]);

  const pct = finished ? 100 : Math.max(5, Number(job?.progress ?? 5));
  return (
    <Alert
      severity={job?.status === "failed" ? "error" : finished ? "success" : "info"}
      sx={{ alignItems: "center" }}
      data-testid="tier-recalc-progress"
    >
      <Typography variant="body2" sx={{ fontWeight: 700, ...num }}>
        {job?.status === "failed"
          ? t("customers.tiers.settings.recalcFailed")
          : finished
            ? t("customers.tiers.settings.recalcDone", { count: Number(job?.result_payload?.moved ?? 0) })
            : t("customers.tiers.settings.recalcRunning", { done: job?.processed_count ?? 0, total: job?.total_count ?? 0 })}
      </Typography>
      {!finished && <LinearProgress variant="determinate" value={pct} sx={{ mt: 0.75, height: 6, borderRadius: 3 }} />}
    </Alert>
  );
}

export default function CustomerTiersSettingsPage() {
  const { t } = useTranslation();
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const isNarrow = useMediaQuery("(max-width:599.95px)");

  const { data, isLoading, isError } = useTierSettings();
  const saved = data?.settings ?? null;
  const [draft, setDraft] = useState<TierSettings | null>(null);
  const [preview, setPreview] = useState<TierPreviewResponse | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [showChanges, setShowChanges] = useState(false);
  const [jobId, setJobId] = useState<number | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [revertTarget, setRevertTarget] = useState<TierSettingsHistoryEntry | null>(null);

  const previewMutation = usePreviewTierSettings();
  const saveMutation = useUpdateTierSettings();
  const applyMutation = useApplyTierSuggestion();
  const dismissMutation = useDismissTierSuggestion();
  const revertMutation = useRevertTierSettings();

  useEffect(() => {
    if (saved && !draft) setDraft(structuredClone(saved));
  }, [saved, draft]);

  const issues = useMemo(() => (draft ? validateTierDraft(draft) : []), [draft]);
  const dirty = !!draft && !sameSettings(draft, saved);

  // Debounced live preview from the server (only for a valid draft).
  const previewMutate = previewMutation.mutate;
  useEffect(() => {
    if (!draft || issues.length > 0) return;
    const handle = window.setTimeout(() => {
      previewMutate(draft, {
        onSuccess: (res) => {
          setPreview(res);
          setPreviewError(null);
        },
        onError: (err: any) => setPreviewError(err?.response?.data?.message || err?.message || t("common.errorOccurred")),
      });
    }, 600);
    return () => window.clearTimeout(handle);
  }, [draft, issues.length, previewMutate, t]);

  const set = (patch: Partial<TierSettings>) => setDraft((d) => (d ? { ...d, ...patch } : d));
  const setTier = (index: number, patch: Partial<TierDefinition>) =>
    setDraft((d) => (d ? { ...d, tiers: d.tiers.map((x, i) => (i === index ? { ...x, ...patch } : x)) } : d));

  const startJob = (res: { job?: any }) => {
    const id = Number(res?.job?.job_id);
    if (Number.isFinite(id) && id > 0) setJobId(id);
  };

  const onSave = async () => {
    if (!draft) return;
    setSaveError(null);
    try {
      const res = await saveMutation.mutateAsync(draft);
      setDraft(structuredClone(res.settings));
      startJob(res);
    } catch (err: any) {
      setSaveError(err?.response?.data?.message || err?.message || t("common.errorOccurred"));
    }
  };

  const onApplySuggestion = async () => {
    setSaveError(null);
    try {
      const res = await applyMutation.mutateAsync();
      setDraft(structuredClone(res.settings));
      startJob(res);
    } catch (err: any) {
      setSaveError(err?.response?.data?.message || err?.message || t("common.errorOccurred"));
    }
  };

  const onConfirmRevert = async () => {
    if (!revertTarget) return;
    setSaveError(null);
    try {
      const res = await revertMutation.mutateAsync(revertTarget.history_id);
      setDraft(structuredClone(res.settings));
      startJob(res);
    } catch (err: any) {
      setSaveError(err?.response?.data?.message || err?.message || t("common.errorOccurred"));
    } finally {
      setRevertTarget(null);
    }
  };

  if (isLoading || !draft) {
    return <LinearProgress sx={{ m: 2 }} />;
  }
  if (isError) {
    return <Alert severity="error" sx={{ m: 2 }}>{t("customers.tiers.settings.loadFailed")}</Alert>;
  }

  const suggestion = data?.suggestion ?? null;
  const history = data?.history ?? [];
  const inputBg = isDark ? "#1e293b" : "#ffffff";
  const inputColor = isDark ? "#f8fafc" : "#0f172a";
  const fieldSx = { "& .MuiInputBase-root": { bgcolor: inputBg, color: inputColor } };
  const previewByLevel = new Map((preview?.tiers ?? []).map((b) => [b.level, b]));
  const byPoints = draft.metric === "points";
  const words = {
    amount: t(byPoints ? "customers.badge.settings.fromPoints" : "customers.tiers.settings.minAmount"),
    bills: t(byPoints ? "customers.badge.settings.visits" : "customers.tiers.settings.minBills"),
    either: t(byPoints ? "customers.badge.settings.either" : "customers.tiers.settings.combineEither"),
    both: t(byPoints ? "customers.badge.settings.both" : "customers.tiers.settings.combineBoth"),
  };
  // Lines in rupees make no sense as points (and the other way round), so the two kinds are swapped with their usual lines.
  const changeMetric = (metric: TierSettings["metric"]) => {
    const wasPoints = draft.metric === "points";
    if (wasPoints === (metric === "points")) return set({ metric });
    const rate = draft.points?.rupees_per_point || 100;
    set({ metric, tiers: draft.tiers.map((x) => ({ ...x, min_amount: Math.round(wasPoints ? x.min_amount * rate : x.min_amount / rate) })) });
  };
  const tierName = (tier: TierDefinition) => tier.name.en || `#${tier.level}`;

  const issueText = (i: { code: string; values?: Record<string, string | number> }) =>
    String(t(`customers.tiers.settings.issue.${i.code}`, i.values as any));

  const numberField = (label: string, value: number | null, onChange: (v: number | null) => void, opts?: { nullable?: boolean; testId?: string }) => (
    <TextField
      size="small"
      type="number"
      label={label}
      value={value ?? ""}
      onChange={(e) => {
        const raw = e.target.value;
        onChange(raw === "" ? (opts?.nullable ? null : 0) : Number(raw));
      }}
      slotProps={{ htmlInput: { min: 0, "data-testid": opts?.testId, style: { fontVariantNumeric: "tabular-nums" } } }}
      sx={fieldSx}
    />
  );

  const tierRowFields = (tier: TierDefinition, index: number) => {
    const last = index === draft.tiers.length - 1;
    return (
      <>
        <TextField
          size="small"
          label={t("customers.tiers.settings.nameEn")}
          value={tier.name.en}
          onChange={(e) => setTier(index, { name: { ...tier.name, en: e.target.value } })}
          sx={fieldSx}
          slotProps={{ htmlInput: { "aria-label": `${t("customers.tiers.settings.nameEn")} ${tier.level}` } }}
        />
        <TextField
          size="small"
          label={t("customers.tiers.settings.nameSi")}
          value={tier.name.si ?? ""}
          onChange={(e) => setTier(index, { name: { ...tier.name, si: e.target.value } })}
          sx={fieldSx}
        />
        <TextField
          size="small"
          type="number"
          label={words.amount}
          value={tier.min_amount}
          disabled={last}
          onChange={(e) => setTier(index, { min_amount: e.target.value === "" ? 0 : Number(e.target.value) })}
          slotProps={{ htmlInput: { min: 0, "aria-label": `${words.amount} ${tier.level}`, style: { fontVariantNumeric: "tabular-nums" } } }}
          sx={fieldSx}
        />
        <TextField
          size="small"
          type="number"
          label={words.bills}
          value={tier.min_bills ?? ""}
          disabled={last}
          onChange={(e) => setTier(index, { min_bills: e.target.value === "" ? null : Number(e.target.value) })}
          slotProps={{ htmlInput: { min: 0, style: { fontVariantNumeric: "tabular-nums" } } }}
          sx={fieldSx}
        />
        <TextField
          select
          size="small"
          label={t("customers.tiers.settings.combine")}
          value={tier.combine}
          disabled={last}
          onChange={(e) => setTier(index, { combine: e.target.value as "either" | "both" })}
          sx={fieldSx}
        >
          <MenuItem value="either">{words.either}</MenuItem>
          <MenuItem value="both">{words.both}</MenuItem>
        </TextField>
        <TextField select size="small" label={t("customers.tiers.settings.colour")} value={tier.color} onChange={(e) => setTier(index, { color: e.target.value as TierColorToken })} sx={fieldSx}>
          {COLORS.map((c) => (
            <MenuItem key={c} value={c}>{t(`customers.tiers.settings.colours.${c}`)}</MenuItem>
          ))}
        </TextField>
        <TextField select size="small" label={t("customers.tiers.settings.icon")} value={tier.icon} onChange={(e) => setTier(index, { icon: e.target.value as TierIconToken })} sx={fieldSx}>
          {ICONS.map((c) => (
            <MenuItem key={c} value={c}>{t(`customers.tiers.settings.icons.${c}`)}</MenuItem>
          ))}
        </TextField>
      </>
    );
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2, p: { xs: 1.5, sm: 2.5 }, minHeight: 0, maxWidth: 1280, mx: "auto" }}>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>{t("customers.tiers.settings.title")}</Typography>
        <Typography variant="body2" color="text.secondary">{t("customers.tiers.settings.subtitle")}</Typography>
      </Box>

      {jobId != null && <RecalcProgress jobId={jobId} onDone={() => setJobId(null)} />}
      {saveError && <Alert severity="error" onClose={() => setSaveError(null)}>{saveError}</Alert>}

      {suggestion && (
        <Card
          elevation={0}
          data-testid="tier-suggestion-card"
          sx={{ p: 2, border: `1px solid ${alpha(theme.palette.primary.main, 0.5)}`, bgcolor: alpha(theme.palette.primary.main, isDark ? 0.12 : 0.07) }}
        >
          <Typography sx={{ fontWeight: 800 }}>{t("customers.tiers.settings.suggestionTitle")}</Typography>
          <Typography variant="body2" sx={{ mt: 0.5, ...num }}>
            {suggestion.reason_message || String(t("customers.tiers.settings.suggestionReason", { code: suggestion.reason_code }))}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={num}>
            {t("customers.tiers.settings.suggestionMoves", { count: suggestion.moved_count })}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1.25 }}>
            <Button variant="contained" disableElevation size="small" onClick={onApplySuggestion} disabled={applyMutation.isPending} sx={{ textTransform: "none", fontWeight: 700 }}>
              {t("customers.tiers.settings.applySuggestion")}
            </Button>
            <Button size="small" onClick={() => dismissMutation.mutate()} disabled={dismissMutation.isPending} sx={{ textTransform: "none" }}>
              {t("customers.tiers.settings.dismiss")}
            </Button>
          </Stack>
        </Card>
      )}

      {/* Calculation strip */}
      <Card elevation={0} sx={{ p: 2, border: `1px solid ${theme.palette.divider}` }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.25 }}>{t("customers.tiers.settings.calculation")}</Typography>
        <Box sx={{ display: "grid", gap: 1.25, gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" } }}>
          <TextField select size="small" label={t("customers.tiers.settings.metric")} value={draft.metric} onChange={(e) => changeMetric(e.target.value as TierSettings["metric"])} sx={fieldSx}>
            <MenuItem value="points">{t("customers.badge.settings.metric")}</MenuItem>
            <MenuItem value="paid">{t("customers.tiers.settings.metricPaid")}</MenuItem>
            <MenuItem value="billed">{t("customers.tiers.settings.metricBilled")}</MenuItem>
          </TextField>
          {byPoints && numberField(t("customers.badge.settings.rupeesPerPoint"), draft.points?.rupees_per_point ?? 100, (v) => set({ points: { ...draft.points, rupees_per_point: v ?? 0 } }), { testId: "rupees-per-point" })}
          {byPoints && numberField(t("customers.badge.settings.pointsPerVisit"), draft.points?.points_per_visit ?? 10, (v) => set({ points: { ...draft.points, points_per_visit: v ?? 0 } }), { testId: "points-per-visit" })}
          <TextField select size="small" label={t("customers.tiers.settings.window")} value={draft.window_days} onChange={(e) => set({ window_days: Number(e.target.value) })} sx={fieldSx}>
            {WINDOW_OPTIONS.map((w) => (
              <MenuItem key={w} value={w}>{w === 0 ? t("customers.tiers.settings.windowAll") : t("customers.tiers.settings.windowDays", { count: w })}</MenuItem>
            ))}
          </TextField>
          <TextField select size="small" label={t("customers.tiers.settings.lineMode")} value={draft.line_mode} onChange={(e) => set({ line_mode: e.target.value as "fixed" | "rank" })} sx={fieldSx}>
            <MenuItem value="fixed">{t("customers.tiers.settings.lineFixed")}</MenuItem>
            <MenuItem value="rank">{t("customers.tiers.settings.lineRank")}</MenuItem>
          </TextField>
          {numberField(t("customers.tiers.settings.graceDays"), draft.downgrade_grace_days, (v) => set({ downgrade_grace_days: v ?? 0 }), { testId: "grace-days" })}
          {draft.line_mode === "rank" && (
            <Box sx={{ gridColumn: "1 / -1", display: "flex", gap: 1, flexWrap: "wrap" }} data-testid="rank-shares">
              {draft.tiers.map((tier, i) => (
                <TextField
                  key={tier.level}
                  size="small"
                  type="number"
                  label={t("customers.tiers.settings.rankShare", { name: tierName(tier) })}
                  value={draft.rank_shares[i] ?? 0}
                  onChange={(e) => set({ rank_shares: draft.rank_shares.map((s, j) => (j === i ? Number(e.target.value) : s)) })}
                  slotProps={{ htmlInput: { min: 0, max: 100, style: { fontVariantNumeric: "tabular-nums" } } }}
                  sx={{ width: 140, ...fieldSx }}
                />
              ))}
            </Box>
          )}
          <FormControlLabel
            control={<Switch checked={draft.monthly_check} onChange={(e) => set({ monthly_check: e.target.checked })} />}
            label={t("customers.tiers.settings.monthlyCheck")}
            sx={{ gridColumn: { xs: "1 / -1", md: "auto" } }}
          />
          <FormControlLabel
            control={<Switch checked={draft.unpaid_cap.enabled} onChange={(e) => set({ unpaid_cap: { ...draft.unpaid_cap, enabled: e.target.checked } })} />}
            label={t("customers.tiers.settings.unpaidCap")}
            sx={{ gridColumn: { xs: "1 / -1", md: "auto" } }}
          />
          {draft.unpaid_cap.enabled && (
            <>
              {numberField(t("customers.tiers.settings.capMaxOwed"), draft.unpaid_cap.max_owed, (v) => set({ unpaid_cap: { ...draft.unpaid_cap, max_owed: v ?? 0 } }))}
              {numberField(t("customers.tiers.settings.capDays"), draft.unpaid_cap.max_days_since_payment, (v) => set({ unpaid_cap: { ...draft.unpaid_cap, max_days_since_payment: v ?? 0 } }))}
              <TextField select size="small" label={t("customers.tiers.settings.capLevel")} value={draft.unpaid_cap.cap_at_level} onChange={(e) => set({ unpaid_cap: { ...draft.unpaid_cap, cap_at_level: Number(e.target.value) } })} sx={fieldSx}>
                {draft.tiers.map((tier) => (
                  <MenuItem key={tier.level} value={tier.level}>{tierName(tier)}</MenuItem>
                ))}
              </TextField>
            </>
          )}
          <TextField select size="small" label={t("customers.tiers.settings.blacklistLevel")} value={draft.blacklisted_level} onChange={(e) => set({ blacklisted_level: Number(e.target.value) })} sx={fieldSx}>
            {draft.tiers.map((tier) => (
              <MenuItem key={tier.level} value={tier.level}>{tierName(tier)}</MenuItem>
            ))}
          </TextField>
        </Box>
      </Card>

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1.6fr) minmax(0, 1fr)" }, minHeight: 0 }}>
        {/* Tier table */}
        <Card elevation={0} sx={{ p: 2, border: `1px solid ${theme.palette.divider}`, minWidth: 0 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>{t("customers.tiers.settings.tiersTable")}</Typography>
            <Button size="small" startIcon={<AddOutlinedIcon />} disabled={draft.tiers.length >= MAX_TIERS} onClick={() => setDraft(addTier(draft))} sx={{ textTransform: "none", fontWeight: 700 }}>
              {t("customers.tiers.settings.addTier")}
            </Button>
          </Box>
          <Stack spacing={1.25} data-testid={isNarrow ? "tier-cards" : "tier-table"}>
            {draft.tiers.map((tier, index) => {
              const b = previewByLevel.get(tier.level);
              return (
                <Box
                  key={tier.level}
                  sx={{
                    p: 1.25,
                    borderRadius: 2,
                    border: `1px solid ${theme.palette.divider}`,
                    display: "grid",
                    gap: 1,
                    gridTemplateColumns: isNarrow ? "1fr 1fr" : "40px repeat(4, minmax(90px, 1fr))",
                    alignItems: "center",
                  }}
                >
                  <Box sx={{ gridColumn: isNarrow ? "1 / -1" : "auto", display: "flex", alignItems: "center", gap: 1, justifyContent: "space-between" }}>
                    <Typography sx={{ fontWeight: 800, ...num }}>#{tier.level}</Typography>
                    {isNarrow && (
                      <IconButton size="small" aria-label={t("customers.tiers.settings.removeTier")} disabled={draft.tiers.length <= 2} onClick={() => setDraft(removeTier(draft, index))}>
                        <DeleteOutlineOutlinedIcon fontSize="small" />
                      </IconButton>
                    )}
                  </Box>
                  {tierRowFields(tier, index)}
                  <Box sx={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                      <TierBadge tierLevel={tier.level} tierName={tierName(tier)} tierColor={tier.color} tierIcon={tier.icon} size="sm" disableTooltip />
                      <Typography variant="caption" color="text.secondary" sx={num}>
                        {b
                          ? t(byPoints ? "customers.badge.settings.nowLine" : "customers.tiers.settings.nowLine", { count: b.customer_count, share: b.revenue_share_pct })
                          : t("customers.tiers.settings.nowUnknown")}
                      </Typography>
                    </Stack>
                    {!isNarrow && (
                      <IconButton size="small" aria-label={t("customers.tiers.settings.removeTier")} disabled={draft.tiers.length <= 2} onClick={() => setDraft(removeTier(draft, index))}>
                        <DeleteOutlineOutlinedIcon fontSize="small" />
                      </IconButton>
                    )}
                  </Box>
                </Box>
              );
            })}
          </Stack>
        </Card>

        {/* Live preview */}
        <Card elevation={0} sx={{ p: 2, border: `1px solid ${theme.palette.divider}`, minWidth: 0 }} data-testid="tier-preview">
          <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>{t("customers.tiers.settings.preview")}</Typography>
          {issues.length > 0 ? (
            <Typography variant="caption" color="text.secondary">{t("customers.tiers.settings.previewBlocked")}</Typography>
          ) : previewError ? (
            <Alert severity="error">{previewError}</Alert>
          ) : !preview ? (
            <LinearProgress />
          ) : (
            <Stack spacing={1.25}>
              {preview.tiers.map((b) => (
                <Box key={b.level}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{b.name}</Typography>
                    <Typography variant="body2" sx={num}>
                      {b.customer_count} ({b.customer_share_pct}%) · {metricText(t, draft.metric, b.metric_total)}
                    </Typography>
                  </Box>
                  <TierBar color={b.color} pct={b.customer_share_pct} />
                </Box>
              ))}
              <Button
                size="small"
                onClick={() => setShowChanges((v) => !v)}
                endIcon={showChanges ? <ExpandLessOutlinedIcon /> : <ExpandMoreOutlinedIcon />}
                sx={{ textTransform: "none", fontWeight: 700, alignSelf: "flex-start", ...num }}
                data-testid="tier-changes-toggle"
              >
                {t("customers.tiers.settings.wouldChange", { count: preview.moved_count })}
              </Button>
              <Collapse in={showChanges} unmountOnExit>
                <Stack spacing={0.5} sx={{ maxHeight: 280, overflowY: "auto" }} data-testid="tier-changes-list">
                  {preview.changes.length === 0 && (
                    <Typography variant="caption" color="text.secondary">{t("customers.tiers.settings.noChanges")}</Typography>
                  )}
                  {preview.changes.map((c) => (
                    <Box key={c.customer_id} sx={{ display: "flex", justifyContent: "space-between", gap: 1, ...num }}>
                      <Typography variant="caption" sx={{ fontWeight: 700 }} noWrap>{c.display_name}</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
                        {c.from_name ?? t("customers.tiers.unrankedShort")} → {c.to_name} · {metricText(t, draft.metric, c.metric_value)}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </Collapse>
            </Stack>
          )}
        </Card>
      </Box>

      {issues.length > 0 && (
        <Alert severity="warning" data-testid="tier-issues">
          <Stack component="ul" sx={{ m: 0, pl: 2 }}>
            {issues.map((i, idx) => (
              <li key={idx}>{issueText(i)}</li>
            ))}
          </Stack>
        </Alert>
      )}

      <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end", position: "sticky", bottom: 0, py: 1, bgcolor: "background.default" }}>
        <Button disabled={!dirty} onClick={() => saved && setDraft(structuredClone(saved))} sx={{ textTransform: "none" }}>
          {t("customers.tiers.settings.discard")}
        </Button>
        <Button variant="contained" disableElevation disabled={!dirty || issues.length > 0 || saveMutation.isPending} onClick={onSave} sx={{ textTransform: "none", fontWeight: 700 }}>
          {t("customers.tiers.settings.save")}
        </Button>
      </Box>

      {/* Settings history */}
      <Card elevation={0} sx={{ p: 2, border: `1px solid ${theme.palette.divider}` }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>{t("customers.tiers.settings.history")}</Typography>
        {history.length === 0 ? (
          <Typography variant="caption" color="text.secondary">{t("customers.tiers.settings.noHistory")}</Typography>
        ) : (
          <Stack spacing={0.75} data-testid="tier-settings-history">
            {history.map((h) => (
              <Box key={h.history_id} sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                  <Typography variant="caption" sx={num}>{new Date(h.createdAt).toLocaleString()}</Typography>
                  <Chip size="small" variant="outlined" label={h.source} sx={{ height: 20, fontSize: "0.68rem" }} />
                  <Typography variant="caption" color="text.secondary" sx={num}>
                    {t("customers.tiers.settings.historyMoved", { count: h.customers_moved })}
                    {h.ChangedByUser ? ` · ${h.ChangedByUser.username}` : ""}
                  </Typography>
                </Stack>
                <Button size="small" onClick={() => setRevertTarget(h)} sx={{ textTransform: "none", fontWeight: 700 }}>
                  {t("customers.tiers.settings.revert")}
                </Button>
              </Box>
            ))}
          </Stack>
        )}
      </Card>

      <Dialog open={!!revertTarget} onClose={() => setRevertTarget(null)}>
        <DialogTitle>{t("customers.tiers.settings.revertTitle")}</DialogTitle>
        <DialogContent>
          <DialogContentText>{t("customers.tiers.settings.revertBody")}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRevertTarget(null)}>{t("common.cancel")}</Button>
          <Button variant="contained" disableElevation onClick={onConfirmRevert} disabled={revertMutation.isPending}>
            {t("customers.tiers.settings.revert")}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
