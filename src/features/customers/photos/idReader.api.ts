import { useFeature } from "@/features/plan/usePlan";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

// Reads the new customer's card, to fill the form. Off; test = only made-up sample cards; on = customers' cards.
export type ReaderMode = "off" | "test" | "on";
export interface IdReader {
  mode: ReaderMode;
  has_key: boolean;
  can_read_customers: boolean;
}
export interface CardFields {
  nic_number: string;
  first_name: string;
  last_name: string;
  address_line1: string;
  number_doubtful: boolean;
}

const KEY = ["id-reader"] as const;
export const useIdReader = (enabled = true) => {
  const included = useFeature("customers.id_reading");
  const query = useQuery({ queryKey: KEY, queryFn: async (): Promise<IdReader | null> => ((await api.get("/customers/id-reader")) as any)?.data ?? null, staleTime: 60_000, retry: false, enabled: enabled && included });
  return { data: included ? query.data : null };
};
export const useSaveIdReader = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (mode: ReaderMode): Promise<IdReader> => ((await api.put("/customers/id-reader", { mode })) as any).data,
    onSuccess: (data) => client.setQueryData(KEY, data),
  });
};
export const readCard = async (what: { photo_ids: number[] } | { sample: number }, signal: AbortSignal): Promise<CardFields> =>
  ((await api.post("/customers/read-id", what, { signal, timeout: 60_000 })) as any).data;
