import { useEffect, useState } from "react";
import { todayLocalStr } from "@/lib/dates";
import { seasonOn } from "./seasons";
import type { SeasonPack } from "./types";

const loaded = new Map<string, SeasonPack>();
let loading = 0;

/** A decoration that cannot be downloaded must not reload the page (main.tsx reloads for real pages). */
export const isLoadingSeason = () => loading > 0;

const asked = () => (import.meta.env.DEV ? new URLSearchParams(window.location.search).get("season") : null);

/** Today's festival, or null. The page never waits for it: it is null until downloaded, and stays null if that fails. */
export function useSeason(): SeasonPack | null {
  const [season] = useState(() => seasonOn(todayLocalStr(), asked()));
  const [pack, setPack] = useState<SeasonPack | null>(() => (season && loaded.get(season.id)) ?? null);

  useEffect(() => {
    if (!season || pack) return;
    let here = true;
    loading++;
    season
      .load()
      .then((module) => {
        loaded.set(season.id, module.default);
        if (here) setPack(module.default);
      })
      .catch(() => {})
      .finally(() => void loading--);
    return () => {
      here = false;
    };
  }, [season, pack]);

  return pack;
}
