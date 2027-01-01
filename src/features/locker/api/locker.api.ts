import { api } from "@/lib/api";

export type CountKind = "START" | "OPENING" | "CLOSING";

export interface PersonRef {
  user_id: number;
  first_name?: string;
  last_name?: string;
}

export interface LockerCount {
  count_id: number;
  kind: CountKind;
  business_date: string;
  counted_at: string;
  counted_amount: number | string;
  expected_amount: number | string | null;
  difference: number | string;
  keep_amount: number | string | null;
  sent_home: number | string;
  left_in_drawer: number | string;
  reason: string | null;
  counted_by_user_id: number | null;
  reviewed_by_user_id: number | null;
  reviewed_at: string | null;
  review_note: string | null;
  CountedBy?: PersonRef | null;
  ReviewedBy?: PersonRef | null;
}

export interface Movement {
  id: string;
  type: "advance" | "payment" | "refund" | "expense" | "cash_out" | "cash_in";
  at: string;
  amount: number;
  method: string;
  in_drawer: boolean;
  payment_id?: number;
  invoice_id?: number;
  expense_id?: number;
  customer_name?: string;
  category?: string;
  description?: string;
  by?: string;
  /** Set when a big button was used. */
  move_id?: number;
  tile_id?: number;
  note?: string | null;
  cancelled?: boolean;
  can_cancel?: boolean;
}

export type Direction = "OUT" | "IN";
export type TileKind = "person" | "place" | "expense" | "other";

export interface LockerTile {
  tile_id: number;
  system_key: string | null;
  kind: TileKind;
  name: string | null;
  icon: string | null;
  photo: string | null;
  sort_order: number;
  is_hidden: boolean;
  /** People only, and only sent to those who manage the locker. Negative = the shop owes them. */
  balance?: number;
}

export interface TileMove {
  move_id: number;
  tile_id: number;
  direction: Direction;
  amount: number | string;
  note: string | null;
  createdAt: string;
  cancelled_at: string | null;
  RecordedBy?: PersonRef | null;
}

export interface HeldAdvance {
  invoice_id: number;
  customer_name: string;
  issued_date: string;
  status: string;
  advance: number;
  refunded: number;
  held: number;
  all_back: boolean;
}

export interface LockerStatus {
  business_date: string;
  timezone: string;
  float: number;
  started: boolean;
  opening: LockerCount | null;
  todays_counts: LockerCount[];
  needs_opening: boolean;
  last_count: LockerCount | null;
  since: string;
  movements: Movement[];
  /** Someone who only counts: the server keeps back what the drawer should hold. */
  blind?: boolean;
  drawer_change: number | null;
  expected_now: number | null;
  held: HeldAdvance[];
  held_total: number;
  keep: number;
  send_home: number | null;
  owner_whatsapp: string | null;
}

export interface StartPreview {
  started: boolean;
  float: number;
  held: HeldAdvance[];
  keep: number;
}

// api.ts already unwraps axios' `response.data`, leaving the server's { status, data } envelope.
const data = <T>(body: any): T => body?.data as T;

export const fetchStatus = async () => data<LockerStatus>(await api.get("/locker/status"));
export const recordOpening = async (p: { amount: number; reason?: string }) =>
  data<{ count: LockerCount; owner_whatsapp: string | null }>(await api.post("/locker/opening", p));
export const explainCount = async (p: { count_id: number; reason: string }) =>
  ((await api.patch(`/locker/counts/${p.count_id}/reason`, { reason: p.reason })) as any).data as LockerCount;

export const recordClosing = async (p: { counted: number; sent_home?: number; reason?: string }) =>
  data<{ count: LockerCount }>(await api.post("/locker/closing", p));
export const fetchTiles = async () => data<LockerTile[]>(await api.get("/locker/tiles"));
export const saveTile = async ({ tile_id, ...p }: { tile_id?: number; kind?: TileKind; name?: string; photo?: string | null; is_hidden?: boolean }) =>
  data<LockerTile>(tile_id ? await api.patch(`/locker/tiles/${tile_id}`, p) : await api.post("/locker/tiles", p));
export const fetchTileMoves = async (tileId: number) => data<TileMove[]>(await api.get(`/locker/tiles/${tileId}/moves`));
export const recordMove = async (p: { tile_id: number; direction: Direction; amount: number; note?: string }) => data<TileMove>(await api.post("/locker/moves", p));
export const cancelMove = async (moveId: number) => data<TileMove>(await api.post(`/locker/moves/${moveId}/cancel`));
export const changePaymentMethod = async (p: { payment_id: number; method: string }) =>
  data(await api.patch(`/locker/payments/${p.payment_id}/method`, { method: p.method }));
export const fetchStartPreview = async () => data<StartPreview>(await api.get("/locker/start"));
export const startLocker = async (p: { counted: number; at_home_invoice_ids: number[]; sent_home?: number; reason?: string }) =>
  data<{ count: LockerCount }>(await api.post("/locker/start", p));
export const fetchHistory = async (p: { limit?: number; offset?: number } = {}) =>
  data<{ total: number; rows: LockerCount[] }>(await api.get("/locker/history", { params: p }));
export const reviewCount = async (p: { count_id: number; note?: string }) => data(await api.patch(`/locker/counts/${p.count_id}/review`, { note: p.note }));
export const setFloat = async (amount: number) => data<{ float: number }>(await api.put("/locker/float", { amount }));
