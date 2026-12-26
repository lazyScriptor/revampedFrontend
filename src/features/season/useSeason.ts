import { useEffect, useState } from "react";
import { SEASONS } from "./seasons";
import type { SeasonPack } from "./types";
import { useLookId } from "./useLook";

const loaded = new Map<string, SeasonPack>();
let loading = 0;

/** A decoration that cannot be downloaded must not reload the page (main.tsx reloads for real pages). */
export const isLoadingSeason = () => loading > 0;

/** The pictures of the look in use, or null. The page never waits for them: null until downloaded, and null if that fails. */
export function useSeason(): SeasonPack | null {
  const id = useLookId();
  const [, setArrived] = useState(0);

  useEffect(() => {
    const season = SEASONS.find((s) => s.id === id);
    if (!season || loaded.has(id)) return;
    let here = true;
    loading++;
    season
      .load()
      .then((module) => {
        loaded.set(id, module.default);
        if (here) setArrived((n) => n + 1);
      })
      .catch(() => {})
      .finally(() => void loading--);
    return () => {
      here = false;
    };
  }, [id]);

  return loaded.get(id) ?? null;
}
