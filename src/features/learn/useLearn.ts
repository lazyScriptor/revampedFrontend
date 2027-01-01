import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { GuideId, Lang } from "./types";

interface LearnState {
  open: boolean;
  /** Null until the reader picks one; then it stays. */
  lang: Lang | null;
  /** Lessons already read, as "guide/lesson". */
  seen: string[];
  /** Where each guide was left, so closing it to try a step doesn't lose the page. */
  at: Partial<Record<GuideId, string>>;
  setOpen: (open: boolean) => void;
  setLang: (lang: Lang) => void;
  visit: (guide: GuideId, lesson: string) => void;
}

export const useLearn = create<LearnState>()(
  persist(
    (set) => ({
      open: false,
      lang: null,
      seen: [],
      at: {},
      setOpen: (open) => set({ open }),
      setLang: (lang) => set({ lang }),
      visit: (guide, lesson) =>
        set((s) => {
          const key = `${guide}/${lesson}`;
          return { at: { ...s.at, [guide]: lesson }, seen: s.seen.includes(key) ? s.seen : [...s.seen, key] };
        }),
    }),
    { name: "geargrid-learn", partialize: (s) => ({ lang: s.lang, seen: s.seen }) },
  ),
);

/** The guide for the screen that is open, or null when that screen has none yet. */
export const guideFor = (path: string, mode?: string): GuideId | null =>
  !/^\/invoices\/?$/.test(path) ? null : mode === "manage" ? "bills" : mode === "settle" ? "settle" : "new";
