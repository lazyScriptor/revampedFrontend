import { useQuery } from "@tanstack/react-query";
import { fetchRetailSettings } from "../api/retail.api";
import { DEFAULT_RETAIL_SETTINGS } from "../api/types";
import { useRetailEnabled } from "../useRetailEnabled";
import { KEPT, LIST_STALE_MS } from "../cachePolicy";

export const RETAIL_SETTINGS_KEY = ["retail", "settings"] as const;

export const useRetailSettings = () => {
  const enabled = useRetailEnabled();
  const q = useQuery({
    queryKey: RETAIL_SETTINGS_KEY,
    queryFn: fetchRetailSettings,
    enabled,
    ...KEPT,
    staleTime: LIST_STALE_MS,
  });
  return { settings: q.data ?? DEFAULT_RETAIL_SETTINGS, isLoading: q.isLoading, isLoaded: q.isSuccess };
};
