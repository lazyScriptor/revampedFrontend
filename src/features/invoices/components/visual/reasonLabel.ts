import { DEFAULT_REASONS } from "@/features/activity/constants";
import type { ActivitySettingsPayload, ReasonListKey, ReasonOption } from "@/features/activity/types";

const REASON_KEY_ALIASES: Record<string, string> = {
  early_return: "returned_early",
};

function findOption(list: ReasonOption[] | undefined, key: string): ReasonOption | undefined {
  if (!Array.isArray(list)) return undefined;
  return list.find((opt) => opt.key === key);
}

/**
 * Resolves a stored reason key (e.g. "regular_customer", "early_return") to its
 * human-readable English or Sinhala label using shop activity settings with
 * DEFAULT_REASONS fallback so it works both live and offline/in tests.
 */
export function resolveReasonLabel(
  key: string | null | undefined,
  listKey: ReasonListKey,
  settings: ActivitySettingsPayload | null | undefined,
  language: string | undefined,
  serverLabel?: string | null,
): string {
  const rawKey = String(key || "").trim();
  const isSi = Boolean(language?.startsWith("si"));

  const pickLabel = (opt: ReasonOption) => (isSi ? opt.label_si || opt.label_en : opt.label_en || opt.label_si);

  if (rawKey) {
    const candidates = [rawKey, REASON_KEY_ALIASES[rawKey]].filter(Boolean) as string[];

    for (const candidate of candidates) {
      const fromSettings = findOption(settings?.reasons?.[listKey], candidate);
      if (fromSettings) return pickLabel(fromSettings);

      const fromDefaults = findOption(DEFAULT_REASONS[listKey], candidate);
      if (fromDefaults) return pickLabel(fromDefaults);
    }

    // Fallback across all reason lists (e.g., refund reason key reused on a discount)
    const allLists: ReasonListKey[] = ["discount", "refund", "backdate", "void"];
    for (const candidate of candidates) {
      for (const other of allLists) {
        if (other === listKey) continue;
        const hit =
          findOption(settings?.reasons?.[other], candidate) ||
          findOption(DEFAULT_REASONS[other], candidate);
        if (hit) return pickLabel(hit);
      }
    }
  }

  if (serverLabel && serverLabel.trim() && serverLabel.trim() !== rawKey) {
    return serverLabel.trim();
  }
  return rawKey;
}
