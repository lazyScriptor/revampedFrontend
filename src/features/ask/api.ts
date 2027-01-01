// A shop's side of Ask GearGrid.
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { useAuthStore } from "@/stores/useAuthStore";

export interface AskKind {
  id: string;
  name_en: string;
  name_si: string;
  cost: number;
}
export interface AskQuestion {
  id: number;
  kind: string;
  kind_name_en: string | null;
  kind_name_si: string | null;
  topic: string | null;
  body: string;
  cost: number;
  status: "waiting" | "answered" | "declined" | "cancelled";
  answer: string | null;
  answered_at: string | null;
  asked_at: string;
  asked_by: string;
  follow_up_of: number | null;
  mine: boolean;
  unread: boolean;
  can_follow_up: boolean;
}
export interface AskBalance {
  month: string;
  allowance: number;
  extra: number;
  held: number;
  used: number;
  left: number;
}
export interface AskData {
  enabled: boolean;
  is_admin: boolean;
  support: boolean;
  staff_can_ask: boolean;
  can_ask: boolean;
  balance: AskBalance;
  kinds: AskKind[];
  questions: AskQuestion[];
  unread: number;
  upgrade_pending: boolean;
}

export const ASK_KEY = ["ask"] as const;

export const useAsk = (enabled = true) => {
  const signedIn = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ASK_KEY,
    enabled: signedIn && enabled,
    queryFn: async () => ((await api.get("/ask")) as any).data as AskData,
    staleTime: 30 * 1000,
    refetchInterval: 2 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
};

/** An answer arriving on the bell refreshes the box too. */
export const useAskLive = () => {
  const qc = useQueryClient();
  useEffect(() => {
    const socket = getSocket();
    const onNotice = (n: { category?: string | null }) => {
      if (n?.category === "ask_geargrid") qc.invalidateQueries({ queryKey: ASK_KEY });
    };
    socket?.on?.("notification:new", onNotice);
    return () => {
      socket?.off?.("notification:new", onNotice);
    };
  }, [qc]);
};

const useAskMutation = <V,>(run: (vars: V) => Promise<unknown>) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: V) => ((await run(vars)) as any)?.data,
    // Also after a refusal: the credits or the price may have moved.
    onSettled: () => qc.invalidateQueries({ queryKey: ASK_KEY }),
  });
};

/** The same key is sent again on a retry or a double press, so the server saves one question. */
const keyed = (key: string) => ({ headers: { "Idempotency-Key": key } });

export const useSendQuestion = () =>
  useAskMutation((v: { key: string; kind: string; body: string; expected_cost: number; topic?: string | null; screen?: string }) => {
    const { key, ...body } = v;
    return api.post("/ask/questions", body, keyed(key));
  });

export const useSendFollowUp = () =>
  useAskMutation((v: { key: string; id: number; body: string }) => api.post(`/ask/questions/${v.id}/follow-up`, { body: v.body }, keyed(v.key)));

export const useCancelQuestion = () => useAskMutation((id: number) => api.post(`/ask/questions/${id}/cancel`));
export const useMarkSeen = () => useAskMutation((_: void) => api.post("/ask/seen"));
export const useStaffCanAsk = () => useAskMutation((staff_can_ask: boolean) => api.put("/ask/staff", { staff_can_ask }));
export const useRequestUpgrade = () => useAskMutation((v: { topic: string; screen: string }) => api.post("/ask/upgrade", v));

export const newKey = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
