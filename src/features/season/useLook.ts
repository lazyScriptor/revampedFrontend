import { useFeature } from "@/features/plan/usePlan";
import { useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { todayLocalStr } from "@/lib/dates";
import { LOOKS, type Look } from "./looks";
import { seasonOn } from "./seasons";

export const ORIGINAL = "original";

interface LookState {
  /** What this person chose on this device: a look, "original", or null to follow the festivals. */
  choice: string | null;
  /** The look to come back to from the original. */
  last: string | null;
  sound: boolean;
  choose: (choice: string) => void;
  setSound: (sound: boolean) => void;
}

export const useLookStore = create<LookState>()(
  persist(
    (set) => ({
      choice: null,
      last: null,
      sound: false,
      choose: (choice) => set((s) => ({ choice, last: choice === ORIGINAL ? s.last : choice })),
      setSound: (sound) => set({ sound }),
    }),
    { name: "geargrid-look" },
  ),
);

/** Only while developing: ?season=vesak shows that one, ?season=off the original. */
const asked = () => (import.meta.env.DEV ? new URLSearchParams(window.location.search).get("season") : null);

/** The look for `today` (YYYY-MM-DD): the person's choice; without one, the festival's, and otherwise the original. */
export const lookIdFor = (choice: string | null, today: string): string => choice ?? seasonOn(today)?.id ?? ORIGINAL;

export function useLookId(): string {
  const choice = useLookStore((s) => s.choice);
  const [today] = useState(todayLocalStr);
  const [wanted] = useState(asked);
  if (!useFeature("settings.festive")) return ORIGINAL;
  return choice === null && wanted ? (wanted === "off" ? ORIGINAL : wanted) : lookIdFor(choice, today);
}

/** The night colours to use, or null for the original. */
export function useLook(): Look | null {
  const id = useLookId();
  return LOOKS.find((l) => l.id === id) ?? null;
}

/** One press: to the original, and back again. */
export function useLookSwitch() {
  const id = useLookId();
  const { last, choose } = useLookStore();
  const [today] = useState(todayLocalStr);
  const on = id !== ORIGINAL;
  return { on, press: () => choose(on ? ORIGINAL : (last ?? seasonOn(today)?.id ?? "night")) };
}
