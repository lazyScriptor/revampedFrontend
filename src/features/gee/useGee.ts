import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useFeature } from "@/features/plan/usePlan";

/** This person's choice on this device. */
export const useGeeStore = create<{ shown: boolean; setShown: (shown: boolean) => void }>()(
  persist((set) => ({ shown: true, setShown: (shown) => set({ shown }) }), { name: "geargrid-gee" }),
);

/** False when the person, or the shop's plan, has Gee switched off. */
export function useGeeOn(): boolean {
  const shown = useGeeStore((s) => s.shown);
  return useFeature("settings.gee") && shown;
}
