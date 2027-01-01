import { create } from "zustand";

interface AskUi {
  open: boolean;
  /** The locked screen the box was opened from, if any. */
  topic: string | null;
  openAsk: (topic?: string | null) => void;
  close: () => void;
}

export const useAskStore = create<AskUi>()((set) => ({
  open: false,
  topic: null,
  openAsk: (topic = null) => set({ open: true, topic }),
  close: () => set({ open: false, topic: null }),
}));
