import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { AskBalance, AskKind, AskQuestion } from "@/features/ask/api";

export type AskFilter = "waiting" | "answered" | "declined" | "upgrades";
export interface ConsoleQuestion extends Omit<AskQuestion, "mine" | "unread" | "can_follow_up"> {
  tenant_id: string;
  shop: string;
  tier: string | null;
  screen: string | null;
  by_support: boolean;
  month: string;
  parent: { body: string; answer: string | null } | null;
}
export interface ConsoleList {
  total: number;
  page: number;
  pages: number;
  questions: ConsoleQuestion[];
}
export interface CreditEntry {
  id: number;
  month: string;
  type: "allowance" | "grant" | "reserve" | "charge" | "release";
  amount: number;
  reason: string | null;
  at: string;
  question_id: number | null;
  kind: string | null;
  by: string | null;
  cost: number | null;
}
export type PriceKind = AskKind & { active: boolean };

const get = async (url: string) => ((await api.get(url)) as any).data;

export const useAskWaiting = () =>
  useQuery({ queryKey: ["sa-ask-waiting"], queryFn: async () => (await get("/super-admin/ask/waiting")).waiting as number, refetchInterval: 30 * 1000 });

export const useAskQuestions = (filter: AskFilter, page: number) =>
  useQuery({
    queryKey: ["sa-ask-questions", filter, page],
    queryFn: async () => (await get(`/super-admin/ask/questions?filter=${filter}&page=${page}`)) as ConsoleList,
    refetchInterval: 30 * 1000,
    placeholderData: (prev) => prev,
  });

const useConsoleMutation = <V,>(run: (v: V) => Promise<unknown>) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: V) => ((await run(v)) as any)?.data,
    onSettled: () => {
      for (const key of ["sa-ask-questions", "sa-ask-waiting", "sa-ask-credits", "sa-ask-prices"]) qc.invalidateQueries({ queryKey: [key] });
    },
  });
};

export const useAnswer = () => useConsoleMutation((v: { id: number; answer: string }) => api.post(`/super-admin/ask/questions/${v.id}/answer`, { answer: v.answer }));
export const useDecline = () => useConsoleMutation((v: { id: number; reason: string }) => api.post(`/super-admin/ask/questions/${v.id}/decline`, { reason: v.reason }));

export const useShopCredits = (tenantId: string) =>
  useQuery({
    queryKey: ["sa-ask-credits", tenantId],
    queryFn: async () => (await get(`/super-admin/tenants/${tenantId}/credits`)) as { shop: string; balance: AskBalance; history: CreditEntry[] },
  });
export const useGiveCredits = (tenantId: string) =>
  useConsoleMutation((v: { amount: number; reason: string }) => api.post(`/super-admin/tenants/${tenantId}/credits`, v));

export const usePrices = (enabled: boolean) =>
  useQuery({ queryKey: ["sa-ask-prices"], enabled, queryFn: async () => (await get("/super-admin/ask/settings")) as { version: number; kinds: PriceKind[] }, refetchOnWindowFocus: false });
export const useSavePrices = () => useConsoleMutation((v: { version: number; kinds: PriceKind[] }) => api.put("/super-admin/ask/settings", v));
