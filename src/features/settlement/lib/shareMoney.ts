/**
 * How today's money is shared across bills, mirroring `previewSettlement` on the server:
 *   1. bills with a fixed amount (`bill_amounts`) take it first, in queue order,
 *      never more than they owe or than is left;
 *   2. the rest of the money fills the other bills in queue order;
 *   3. whatever is left over is change or credit.
 * All in cents. This only drives the fill the moment the cashier types; the server's
 * preview replaces it, and saving always uses the server's figures.
 */
export interface ShareBill {
  invoice_id: number;
  owed_now: number;
}

export interface ShareResult {
  applied: Map<number, number>;
  leftover: number;
  total_applied: number;
}

const toCents = (n: number) => Math.round((Number.isFinite(n) ? n : 0) * 100);

export function shareMoney(
  billsInQueueOrder: ShareBill[],
  pool: number,
  fixed: Record<number, number> | Map<number, number> = {},
): ShareResult {
  const fixedMap = fixed instanceof Map ? fixed : new Map(Object.entries(fixed).map(([k, v]) => [Number(k), v]));
  let left = Math.max(0, toCents(pool));
  const appliedCents = new Map<number, number>();

  for (const b of billsInQueueOrder) {
    if (!fixedMap.has(b.invoice_id)) continue;
    const want = Math.max(0, toCents(fixedMap.get(b.invoice_id) ?? 0));
    const take = Math.min(want, Math.max(0, toCents(b.owed_now)), left);
    appliedCents.set(b.invoice_id, take);
    left -= take;
  }
  for (const b of billsInQueueOrder) {
    if (fixedMap.has(b.invoice_id)) continue;
    const take = Math.min(Math.max(0, toCents(b.owed_now)), left);
    appliedCents.set(b.invoice_id, take);
    left -= take;
  }

  const applied = new Map<number, number>();
  let total = 0;
  for (const [id, c] of appliedCents) {
    applied.set(id, c / 100);
    total += c;
  }
  return { applied, leftover: left / 100, total_applied: total / 100 };
}

/** Equal shares of `pool` (in cents, remainder to the first bills), capped at what each owes. */
export function splitEvenly(billsInQueueOrder: ShareBill[], pool: number): Record<number, number> {
  const owing = billsInQueueOrder.filter((b) => toCents(b.owed_now) > 0);
  const out: Record<number, number> = {};
  let left = Math.max(0, toCents(pool));
  let open = [...owing];
  // Repeat: bills that owe less than an equal share are filled, the rest share what remains.
  while (open.length > 0 && left > 0) {
    const share = Math.floor(left / open.length);
    const small = open.filter((b) => toCents(b.owed_now) - toCents(out[b.invoice_id] ?? 0) <= share);
    if (small.length === 0) {
      let extra = left - share * open.length;
      for (const b of open) {
        const add = share + (extra > 0 ? 1 : 0);
        if (extra > 0) extra -= 1;
        out[b.invoice_id] = (toCents(out[b.invoice_id] ?? 0) + add) / 100;
      }
      left = 0;
      break;
    }
    for (const b of small) {
      const need = toCents(b.owed_now) - toCents(out[b.invoice_id] ?? 0);
      out[b.invoice_id] = toCents(b.owed_now) / 100;
      left -= need;
    }
    open = open.filter((b) => !small.includes(b));
  }
  return out;
}
