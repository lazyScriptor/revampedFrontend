import type { TierDefinition, TierSettings } from "../api/customerTiers.api";

export const WINDOW_OPTIONS = [30, 90, 180, 365, 0] as const;
export const MAX_TIERS = 6;
export const MIN_TIERS = 2;

export type TierDraftIssue = { code: string; values?: Record<string, string | number> };

/**
 * Same rules as the server (src/modules/tiers/settings.js) so the screen can explain a problem
 * before saving. The server stays the authority; this only avoids a round trip.
 */
export function validateTierDraft(draft: TierSettings): TierDraftIssue[] {
  const issues: TierDraftIssue[] = [];
  const tiers = draft.tiers ?? [];

  if (tiers.length < MIN_TIERS || tiers.length > MAX_TIERS) {
    issues.push({ code: "tierCount", values: { min: MIN_TIERS, max: MAX_TIERS } });
  }

  tiers.forEach((tier, i) => {
    if (tier.level !== i + 1) issues.push({ code: "levels" });
    if (!tier.name?.en?.trim()) issues.push({ code: "nameRequired", values: { level: tier.level } });
    if (!Number.isFinite(Number(tier.min_amount)) || Number(tier.min_amount) < 0) {
      issues.push({ code: "amountNegative", values: { level: tier.level } });
    }
    if (i > 0 && Number(tier.min_amount) > Number(tiers[i - 1].min_amount)) {
      issues.push({ code: "increasing", values: { level: tier.level, above: tiers[i - 1].level } });
    }
  });

  const last = tiers[tiers.length - 1];
  if (last && (Number(last.min_amount) !== 0 || (last.min_bills !== null && last.min_bills !== undefined))) {
    issues.push({ code: "catchAll" });
  }

  if (draft.metric === "points" && !(Number(draft.points?.rupees_per_point) >= 1 && Number(draft.points?.points_per_visit) >= 0)) {
    issues.push({ code: "points" });
  }

  if (draft.line_mode === "rank") {
    const sum = (draft.rank_shares ?? []).reduce((a, b) => a + Number(b || 0), 0);
    if ((draft.rank_shares ?? []).length !== tiers.length || Math.round(sum * 100) !== 10000) {
      issues.push({ code: "rankShares", values: { sum: Math.round(sum * 100) / 100 } });
    }
  }

  if (draft.unpaid_cap?.enabled) {
    const cap = Number(draft.unpaid_cap.cap_at_level);
    if (!Number.isInteger(cap) || cap < 1 || cap > tiers.length) issues.push({ code: "capLevel" });
    if (Number(draft.unpaid_cap.max_owed) < 0 || Number(draft.unpaid_cap.max_days_since_payment) < 0) {
      issues.push({ code: "capNegative" });
    }
  }

  const black = Number(draft.blacklisted_level);
  if (!Number.isInteger(black) || black < 1 || black > tiers.length) issues.push({ code: "blacklistLevel" });

  const grace = Number(draft.downgrade_grace_days);
  if (!Number.isInteger(grace) || grace < 0 || grace > 120) issues.push({ code: "grace" });

  return issues;
}

/** Re-number levels 1..n and keep rank shares the same length as the tiers. */
export function renumberTiers(draft: TierSettings, tiers: TierDefinition[]): TierSettings {
  const numbered = tiers.map((t, i) => ({ ...t, level: i + 1 }));
  const shares = [...(draft.rank_shares ?? [])];
  while (shares.length < numbered.length) shares.splice(shares.length - 1, 0, 0);
  while (shares.length > numbered.length) shares.splice(shares.length - 2, 1);
  return {
    ...draft,
    tiers: numbered,
    rank_shares: shares,
    unpaid_cap: { ...draft.unpaid_cap, cap_at_level: Math.min(draft.unpaid_cap.cap_at_level, numbered.length) },
    blacklisted_level: Math.min(draft.blacklisted_level, numbered.length),
  };
}

export function addTier(draft: TierSettings): TierSettings {
  if (draft.tiers.length >= MAX_TIERS) return draft;
  const tiers = [...draft.tiers];
  const above = tiers[tiers.length - 2] ?? tiers[0];
  const fresh: TierDefinition = {
    level: tiers.length,
    name: { en: "New tier", si: "" },
    color: "neutral",
    icon: "dot",
    min_amount: Math.max(0, Math.floor(Number(above?.min_amount ?? 1000) / 2)),
    min_bills: null,
    combine: "either",
  };
  tiers.splice(tiers.length - 1, 0, fresh);
  return renumberTiers(draft, tiers);
}

export function removeTier(draft: TierSettings, index: number): TierSettings {
  if (draft.tiers.length <= MIN_TIERS) return draft;
  const tiers = draft.tiers.filter((_, i) => i !== index);
  // The bottom tier must stay the catch-all.
  const lastIdx = tiers.length - 1;
  tiers[lastIdx] = { ...tiers[lastIdx], min_amount: 0, min_bills: null };
  return renumberTiers(draft, tiers);
}

export const sameSettings = (a: TierSettings | null | undefined, b: TierSettings | null | undefined) =>
  JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
