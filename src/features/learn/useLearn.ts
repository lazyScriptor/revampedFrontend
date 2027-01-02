import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Lang } from "./types";

interface LearnState {
  open: boolean;
  /** Null until the reader picks one; then it stays. */
  lang: Lang | null;
  /** Lessons already read, as "guide/lesson". */
  seen: string[];
  /** Where each guide was left, so closing it to try a step doesn't lose the page. */
  at: Record<string, string | undefined>;
  setOpen: (open: boolean) => void;
  setLang: (lang: Lang) => void;
  visit: (guide: string, lesson: string) => void;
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
