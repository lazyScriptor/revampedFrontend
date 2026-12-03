import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  commitCustomerSettlement,
  completeSettlementBills,
  fetchCustomerOpenBills,
  fetchSettlementOverview,
  previewCustomerSettlement,
} from "../api/settlementApi";
import type {
  OpenBill,
  OpenBillsQueryParams,
  SavedSettlement,
  SettlementPreview,
  SettlementPreviewRequest,
} from "../types";

export const SETTLEMENT_KEYS = {
  overview: (customerId: number | null) => ["settlement", "overview", customerId] as const,
  openBills: (customerId: number | null, params: OpenBillsQueryParams) =>
    ["settlement", "open-bills", customerId, params] as const,
};

export function useSettlementOverview(customerId: number | null) {
  return useQuery({
    queryKey: SETTLEMENT_KEYS.overview(customerId),
    queryFn: ({ signal }) => fetchSettlementOverview(customerId!, signal),
    enabled: Boolean(customerId),
    staleTime: 60 * 1000,
  });
}

/** Pages of open bills; "Load more" adds the next page under the ones already shown. */
export function useCustomerOpenBills(customerId: number | null, params: Omit<OpenBillsQueryParams, "page">) {
  const query = useInfiniteQuery({
    queryKey: SETTLEMENT_KEYS.openBills(customerId, params),
    queryFn: ({ pageParam, signal }) => fetchCustomerOpenBills(customerId!, { ...params, page: pageParam }, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.total_pages ? last.page + 1 : undefined),
    enabled: Boolean(customerId),
    staleTime: 30 * 1000,
  });
  const bills = useMemo<OpenBill[]>(() => {
    const seen = new Set<number>();
    const out: OpenBill[] = [];
    for (const page of query.data?.pages ?? []) {
      for (const b of page.bills) {
        if (seen.has(b.invoice_id)) continue;
        seen.add(b.invoice_id);
        out.push(b);
      }
    }
    return out;
  }, [query.data]);
  return {
    bills,
    total: query.data?.pages[0]?.total ?? 0,
    isLoading: query.isLoading,
    isFetchingMore: query.isFetchingNextPage,
    hasMore: Boolean(query.hasNextPage),
    loadMore: () => query.fetchNextPage(),
  };
}

/**
 * The server preview for the current draft, ~300ms after the last change. `previewKey` is the
 * request the shown preview answers, so Save can wait until it matches the draft. The preview is
 * cleared when the customer changes or the request goes away, so one customer's bills never
 * flash on the next one.
 */
export function useDebouncedSettlementPreview(
  customerId: number | null,
  request: SettlementPreviewRequest | null,
  enabled: boolean,
  debounceMs = 300,
) {
  const [state, setState] = useState<{ preview: SettlementPreview | null; key: string | null; customerId: number | null }>({
    preview: null,
    key: null,
    customerId: null,
  });
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seqRef = useRef(0);

  const serialized = useMemo(() => (request ? JSON.stringify(request) : ""), [request]);

  const run = useCallback(async (req: SettlementPreviewRequest, cid: number, key: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const seq = ++seqRef.current;
    setIsUpdating(true);
    try {
      const res = await previewCustomerSettlement(cid, req, controller.signal);
      if (seq !== seqRef.current || controller.signal.aborted) return;
      setState({ preview: res, key, customerId: cid });
      setError(null);
      setIsUpdating(false);
    } catch (err: any) {
      if (err?.name === "CanceledError" || err?.name === "AbortError" || controller.signal.aborted) return;
      if (seq !== seqRef.current) return;
      setError(err?.message || "preview_failed");
      setIsUpdating(false);
    }
  }, []);

  // A new customer: forget the old preview straight away.
  useEffect(() => {
    setState({ preview: null, key: null, customerId });
    setError(null);
  }, [customerId]);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!customerId || !request || !enabled) {
      abortRef.current?.abort();
      seqRef.current++;
      setIsUpdating(false);
      if (!request) {
        setState({ preview: null, key: null, customerId });
        setError(null);
      }
      return;
    }
    setIsUpdating(true);
    timerRef.current = setTimeout(() => run(request, customerId, serialized), debounceMs);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId, serialized, enabled, debounceMs, run]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      abortRef.current?.abort();
    },
    [],
  );

  const setPreview = useCallback(
    (p: SettlementPreview, key: string) => setState({ preview: p, key, customerId }),
    [customerId],
  );

  const preview = state.customerId === customerId ? state.preview : null;
  return {
    preview,
    previewKey: preview ? state.key : null,
    /** The preview answers exactly the current draft and nothing is in flight. */
    isCurrent: Boolean(preview && state.key === serialized && !isUpdating && !error),
    requestKey: serialized,
    setPreview,
    isUpdating,
    error,
  };
}

const invalidateAfterSave = (queryClient: ReturnType<typeof useQueryClient>) => {
  for (const key of [["settlement"], ["invoices"], ["customer-invoices"], ["customers"], ["dashboard", "open-invoices"], ["equipment"]]) {
    queryClient.invalidateQueries({ queryKey: key });
  }
};

export function useCommitSettlement(customerId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      body: SettlementPreviewRequest & { preview_version: string };
      idempotencyKey: string;
    }): Promise<SavedSettlement> => {
      if (!customerId) throw new Error("Missing customerId");
      return commitCustomerSettlement(customerId, vars.body, vars.idempotencyKey);
    },
    onSuccess: () => invalidateAfterSave(queryClient),
  });
}

export function useCompleteSettlementBills(customerId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { invoice_ids: number[]; release_id_card: boolean }) => {
      if (!customerId) throw new Error("Missing customerId");
      return completeSettlementBills(customerId, vars);
    },
    onSuccess: () => invalidateAfterSave(queryClient),
  });
}

/** `prefers-reduced-motion`, read live. */
export function useReducedMotion() {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(query).matches : false,
  );
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(query);
    const on = () => setReduced(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return reduced;
}
