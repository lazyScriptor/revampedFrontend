import type { BillItem as LorryItem } from "../../types";
export type { LorryItem };

/** One walk to the lorry: `n` of the machine `key`. */
export interface Trip {
  id: number;
  key: string;
  n: number;
}

/** Santa never falls far behind a quick cashier: older trips land at once. */
export const MAX_WAITING = 3;

/** The trips still to make after the bill changed from `before` to `after`. The first trip is the one being walked. */
export function nextTrips(trips: Trip[], before: LorryItem[], after: LorryItem[], nextId: number): Trip[] {
  const had = new Map(before.map((i) => [i.key, i.qty]));
  const has = new Map(after.map((i) => [i.key, i.qty]));
  const added = after.filter((i) => i.qty > (had.get(i.key) ?? 0)).map((i, k) => ({ id: nextId + k, key: i.key, n: i.qty - (had.get(i.key) ?? 0) }));
  // something taken off the bill is not carried any more
  const kept = trips.filter((t) => (has.get(t.key) ?? 0) >= (had.get(t.key) ?? 0) && has.has(t.key));
  const all = [...kept, ...added];
  return all.length > MAX_WAITING ? [...(kept.length ? [all[0]] : []), ...all.slice(-(MAX_WAITING - (kept.length ? 1 : 0)))] : all;
}

/** What is on the lorry: the bill without what Santa has yet to bring. */
export function onLorry(items: LorryItem[], trips: Trip[]): LorryItem[] {
  return items
    .map((i) => ({ ...i, qty: i.qty - trips.reduce((n, t) => (t.key === i.key ? n + t.n : n), 0) }))
    .filter((i) => i.qty > 0);
}
