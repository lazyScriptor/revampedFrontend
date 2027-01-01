// The rules of the machine form, apart from how it looks.
import { parseName, renumberName, renumberSinhala } from "../lib/equipmentNumbering";
import type { CategoryOption } from "../components/EquipmentCategoryField";
import type { Equipment } from "../schemas/equipment.schema";

/** Same as the server's limits. */
export const MAX_COPIES = 50;
export const MAX_TOGETHER = 100_000;

export interface MachineValues {
  name: string;
  nameSi: string;
  /** Many of the same, counted together ("50 planks"). Otherwise every machine has its own number. */
  together: boolean;
  count: number;
  groupId: number | null;
  placeId: number | null;
  price: number;
  /** How many days the price covers. */
  days: number;
  /** Price of each day after that; null = worked out from the price. */
  rate: number | null;
  /** The machine's own number; null = the next free one. */
  number: string | null;
  cost: number;
  warrantyMonths: number | null;
  warrantyUntil: string;
}

export const EMPTY: MachineValues = {
  name: "", nameSi: "", together: false, count: 1, groupId: null, placeId: null, price: 0, days: 1, rate: null, number: null, cost: 0, warrantyMonths: null, warrantyUntil: "",
};

/** 250 for 5 days is 50 a day. */
export const usualRate = (price: number, days: number) => Math.round(price / Math.max(1, days));
export const rateOf = (v: Pick<MachineValues, "price" | "days" | "rate">) => v.rate ?? (v.days === 1 ? v.price : usualRate(v.price, v.days));

export const valuesOf = (m: Equipment): MachineValues => {
  const price = Number(m.base_rental_price) || 0;
  const days = Math.max(1, Number(m.minimum_rental_days) || 1);
  const rate = Number(m.extra_daily_rate) || 0;
  const count = Math.max(1, Number(m.total_owned_qty) || 1);
  return {
    name: m.equipment_name || "",
    nameSi: m.equipment_name_si || "",
    together: Boolean(m.is_bulk_item) || count > 1,
    count,
    groupId: m.category_id ?? null,
    placeId: m.warehouse_id ?? null,
    price,
    days,
    rate: rate === rateOf({ price, days, rate: null }) ? null : rate,
    number: m.serial_number || "",
    cost: Number(m.purchase_cost) || 0,
    warrantyMonths: m.warranty_period_months ?? null,
    warrantyUntil: m.end_of_warranty_date ? String(m.end_of_warranty_date).slice(0, 10) : "",
  };
};

/** What a customer pays for one, kept this many days. The same rule as the bill's. */
export const chargeFor = (v: Pick<MachineValues, "price" | "days" | "rate">, days: number) => v.price + Math.max(0, days - v.days) * rateOf(v);
/** The day counts shown as examples: the paid days first, then a little longer. */
export const exampleDays = (days: number) => (days === 1 ? [1, 2, 3, 7] : [days, days + 1, days + 2, Math.max(days + 3, days * 2)]);

const hasSinhala = (s: string) => /[\u0D80-\u0DFF]/.test(s);
/** A name typed in Sinhala needs no second Sinhala name. */
export const needsSinhala = (v: Pick<MachineValues, "name" | "nameSi">) => Boolean(v.nameSi) || !hasSinhala(v.name);

/** Where several machines start counting: the number typed, else after the highest already here. */
export const firstNumber = (name: string, list: Equipment[] = []): number => {
  const typed = parseName(name);
  if (typed.number !== null) return typed.number;
  const same = list.map((m) => parseName(m.equipment_name)).filter((p) => p.key === typed.key);
  return Math.max(0, ...same.map((p) => p.number ?? 0)) + 1;
};

/** The names several machines will get: "Drill - 4", "Drill - 5", "Drill - 6". */
export const namesOf = (v: Pick<MachineValues, "name" | "together" | "count">, first = firstNumber(v.name)): string[] => {
  if (v.together || v.count <= 1) return [v.name.trim()];
  return Array.from({ length: Math.min(v.count, MAX_COPIES) }, (_, i) => renumberName(v.name, first + i));
};

const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\d]+/gu, " ").trim().split(" ").map((w) => w.replace(/(?<=\w{3})s$/, ""));
/** "Battery drill - 3" most likely belongs in "Battery drill", else in "Drills". Nothing clear: null. */
export const guessGroup = (name: string, groups: CategoryOption[]): number | null => {
  const text = ` ${words(name).join(" ")} `;
  let best: { id: number; size: number } | null = null;
  for (const g of groups) {
    const own = words(g.category_name.split("›").pop() ?? "").join(" ");
    if (own.length >= 3 && text.includes(` ${own} `) && own.length > (best?.size ?? 0)) best = { id: g.category_id, size: own.length };
  }
  return best?.id ?? null;
};

/** The machine already here that a typed name means, if any. "Drill - 9" is a new one when there are only eight. */
export const sameMachine = (name: string, list: Equipment[]): Equipment | null => {
  const typed = parseName(name);
  if (typed.text.length < 2) return null;
  return list.find((m) => (typed.number === null ? [m.equipment_name, m.equipment_name_si].some((n) => n && parseName(n).key === typed.key) : m.equipment_name.trim().toLowerCase() === name.trim().toLowerCase())) ?? null;
};

export type Field = "name" | "count" | "group" | "place" | "price" | "number";
export type Problems = Partial<Record<Field, string>>;

interface Checks {
  /** More than one location to choose from. */
  manyPlaces: boolean;
  /** How many more the plan allows; null = no limit. */
  room?: number | null;
  /** Out with customers, and broken. */
  away: number;
  editing: boolean;
  /** "Yes, it is free" was pressed. */
  free: boolean;
}
/** Everything still wrong, as word keys. */
export const problemsOf = (v: MachineValues, c: Checks): Problems => {
  const p: Problems = {};
  if (v.name.trim().length < 2) p.name = "machineForm.needName";
  if (!Number.isInteger(v.count) || v.count < 1) p.count = "machineForm.needCount";
  else if (v.together && v.count < c.away) p.count = "machineForm.tooFew";
  else if (!v.together && !c.editing && v.count > MAX_COPIES) p.count = "machineForm.tooMany";
  else if (!c.editing && typeof c.room === "number" && (v.together ? 1 : v.count) > c.room) p.count = "machineForm.noRoom";
  if (!v.groupId) p.group = "machineForm.needGroup";
  if (c.manyPlaces && !v.placeId) p.place = "machineForm.needPlace";
  if (v.price <= 0 && !c.free) p.price = "machineForm.needPrice";
  if (c.editing && !v.number?.trim()) p.number = "machineForm.needNumber";
  return p;
};

const own = (v: MachineValues) => ({
  equipment_name: v.name.trim(),
  equipment_name_si: v.nameSi.trim() || null,
  category_id: v.groupId,
  warehouse_id: v.placeId,
  base_rental_price: v.price,
  minimum_rental_days: v.days,
  extra_daily_rate: rateOf(v),
  is_bulk_item: v.together,
  total_owned_qty: v.together ? v.count : 1,
  serial_number: v.number?.trim() || null,
  purchase_cost: v.cost || null,
  warranty_period_months: v.warrantyMonths,
  end_of_warranty_date: v.warrantyUntil || null,
});

export const toCreate = (v: MachineValues, first = firstNumber(v.name)) => {
  const several = !v.together && v.count > 1;
  // The names are numbered here so that they come out exactly as shown.
  return {
    ...own(v),
    ...(several ? { equipment_name: renumberName(v.name, first), equipment_name_si: renumberSinhala(v.nameSi, v.name, first) || null, serial_number: null, copies: v.count } : {}),
  };
};

/** Only what was changed, so that someone else's change meanwhile stays. */
export const toUpdate = (before: MachineValues, after: MachineValues) => {
  const a = own(before) as Record<string, unknown>;
  const b = own(after) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(b)) if (a[key] !== b[key]) out[key] = b[key];
  // The count follows the kind, and the server checks the two together.
  if ("is_bulk_item" in out || "total_owned_qty" in out) Object.assign(out, { is_bulk_item: b.is_bulk_item, total_owned_qty: b.total_owned_qty });
  return out;
};

/** Months of guarantee from today, as YYYY-MM-DD. */
export const monthsFromToday = (months: number, today = new Date()) => {
  const d = new Date(today.getFullYear(), today.getMonth() + months, 1);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(Math.min(today.getDate(), last)).padStart(2, "0")].join("-");
};

const CODES: Record<string, Field> = { name_required: "name", qty_invalid: "count", qty_below_out: "count", many_together: "count", category_required: "group", warehouse_required: "place", price_required: "price", number_taken: "number", number_required: "number" };
/** Why the server refused, in the shop's words, and beside which question. */
export const refusal = (err: any, t: (key: string, o?: any) => string): { field?: Field; words: string } => {
  const info = err?.data?.data ?? {};
  const field = CODES[err?.code];
  const words: Record<string, string> = {
    name_required: t("machineForm.needName"),
    qty_invalid: t("machineForm.needCount"),
    qty_below_out: t("machineForm.tooFew", { count: (info.out ?? 0) + (info.broken ?? 0) }),
    many_together: t("machineForm.stayTogether"),
    category_required: t("machineForm.needGroup"),
    warehouse_required: t("machineForm.needPlace"),
    price_required: t("machineForm.needPrice"),
    number_required: t("machineForm.needNumber"),
    number_taken: t(info.removed ? "machineForm.numberWas" : "machineForm.numberTaken", { name: info.name }),
    plan_full: t("machineForm.planFull"),
  };
  if (err?.code && words[err.code]) return { field, words: words[err.code] };
  if (!err?.status) return { words: t("machineForm.noLine") };
  return { words: t(err.status === 403 ? "machineForm.notAllowed" : err.status === 404 ? "machineForm.gone" : "machineForm.notSaved") };
};
