import type { SeasonPack } from "./types";

/**
 * FESTIVALS. The pages only have empty places (see types.ts); a festival fills them.
 *
 * To add one:
 *   1. copy the folder `christmas/`, rename it and draw your own pictures. Leave out any place you do not need.
 *   2. add one line below with its dates. Without dates it never starts by itself; people can still choose it.
 *   3. give it its night colours in looks.ts, under the same id.
 * Try it before its dates with ?season=<id> in the address (only while developing; ?season=off shows none).
 * A festival's code is only downloaded on its dates. To remove one, delete its line and its folder.
 *
 * FUTURE (super admin setting): dates and an on/off switch per shop. See docs/FUTURE_SETTINGS.md.
 */
export interface Season {
  id: string;
  /** First and last day: "MM-DD" for every year (may pass New Year), "YYYY-MM-DD" for one year. */
  dates: [from: string, to: string][];
  load: () => Promise<{ default: SeasonPack }>;
}

export const SEASONS: Season[] = [
  { id: "christmas", dates: [["12-01", "01-06"]], load: () => import("./christmas") },
  { id: "vesak", dates: [], load: () => import("./vesak") },
  { id: "avurudu", dates: [], load: () => import("./avurudu") },
];

/** `today` is YYYY-MM-DD. */
export function isOn({ dates }: Pick<Season, "dates">, today: string): boolean {
  return dates.some(([from, to]) => {
    const day = from.length === 5 ? today.slice(5) : today;
    return from <= to ? day >= from && day <= to : day >= from || day <= to;
  });
}

export const seasonOn = (today: string, asked?: string | null): Season | undefined =>
  asked ? SEASONS.find((s) => s.id === asked) : SEASONS.find((s) => isOn(s, today));
