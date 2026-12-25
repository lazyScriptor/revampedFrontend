// How long the till trusts what it has (owner: nothing is asked again just because a screen is opened).
// Changes arrive as `data:changed` notices; the safety nets are in app/realtimeInvalidation.ts.
export const LIST_STALE_MS = 24 * 60 * 60_000;
export const LEVELS_STALE_MS = 30 * 60_000;

/** Kept on this device and in memory for a day; an empty answer is an answer. */
export const KEPT = {
  meta: { persist: true },
  gcTime: 24 * 60 * 60_000,
  refetchOnWindowFocus: false,
} as const;
