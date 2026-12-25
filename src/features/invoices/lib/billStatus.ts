// The three questions about a bill: is the money right, are the machines back, is the ID card back.
// Only stored facts are used; a time or a date that is not stored is left empty, never guessed.
import { invoiceTotals } from "./invoiceTotals";
import { moneyState, unitsOut } from "./invoiceStatus";
import { summariseInvoice } from "./lineCost";
import { iterationsFor, lastBackAt, returnTracesOf } from "./lineTimes";
import { linesOf, outAtOf, paidTotal, paymentRows, tracesOf } from "../components/billWindow/model";
import { resolveHeldDocument, type HeldDocumentType } from "../components/visual/heldDocument";
import { todayLocalStr } from "@/lib/dates";

export interface MoneyBox {
  state: "paid" | "owes" | "refund";
  amount: number;
  /** Anything received or given back at all. */
  anyPayment: boolean;
  lastAt: string;
}

export interface MachinesBox {
  /** "goods": nothing was rented. "none": the bill's lines are not known. */
  state: "out" | "late" | "back" | "goods" | "none";
  out: number;
  total: number;
  daysLate: number;
  givenAt: string;
  due: string;
  backAt: string;
}

export interface IdBox {
  state: "held" | "back" | "none";
  type: HeldDocumentType;
  returnedAt: string;
}

export interface BillStatus {
  money: MoneyBox;
  machines: MachinesBox;
  id: IdBox;
}

const time = (value: string) => {
  const n = value ? new Date(value).getTime() : NaN;
  return Number.isNaN(n) ? 0 : n;
};

function moneyBox(inv: any): MoneyBox {
  const { state, amount } = moneyState(invoiceTotals(inv).total, paidTotal(inv));
  const valid = paymentRows(inv).filter((p) => !p.voided);
  return {
    state: state === "settled" ? "paid" : state,
    amount,
    anyPayment: valid.length > 0,
    lastAt: valid.reduce((latest, p) => (time(p.at) >= time(latest) ? p.at : latest), ""),
  };
}

function machinesBox(inv: any, today: string): MachinesBox {
  const lines = linesOf(inv);
  const empty = { out: 0, total: 0, daysLate: 0, givenAt: "", due: "", backAt: "" };
  if (lines.length === 0) {
    const goods = inv?.bill_kind === "sale" || (inv?.SaleLines?.length ?? 0) > 0 || Number(inv?.sale_total) > 0;
    return goods ? { ...empty, state: "goods", givenAt: String(inv?.issued_date || inv?.createdAt || "") } : { ...empty, state: "none" };
  }

  const traces = returnTracesOf(inv);
  const out = unitsOut(lines);
  const total = lines.reduce((s, l) => s + Number(l.borrow_quantity || 0), 0);
  const info = summariseInvoice(lines, today, { issuedAt: inv?.issued_date || inv?.createdAt }).lines;
  const outstanding = lines.map((line, i) => ({ line, info: info[i] })).filter(({ line }) => unitsOut([line]) > 0);
  const daysLate = outstanding.reduce((most, o) => (o.info.isOverdue ? Math.max(most, o.info.daysLate) : most), 0);
  const givenAt = lines.map((l) => outAtOf(inv, l)).filter(Boolean).sort((a, b) => time(a) - time(b))[0] || "";
  const due = outstanding.map((o) => o.info.dueDate).filter(Boolean).sort()[0] || "";
  const backAt = lines
    .map((l) => lastBackAt(l, iterationsFor(l.line_id, traces)) || "")
    .filter(Boolean)
    .reduce((latest, at) => (time(at) >= time(latest) ? at : latest), "");
  const state = out === 0 ? "back" : daysLate > 0 ? "late" : "out";
  return { state, out, total, daysLate, givenAt, due, backAt };
}

function idBox(inv: any): IdBox {
  const { type, held, returnedAt } = resolveHeldDocument(inv);
  if (held) return { state: "held", type, returnedAt: "" };
  // Kept once if anything says so: the type, the hand-back date, or the history.
  const recorded = tracesOf(inv).some((t) => ["ID_RETAINED", "ID_RELEASED"].includes(String(t?.event_action)));
  if (type || returnedAt || recorded) return { state: "back", type, returnedAt: returnedAt || "" };
  return { state: "none", type: null, returnedAt: "" };
}

export const billStatus = (inv: any, today: string = todayLocalStr()): BillStatus => ({
  money: moneyBox(inv),
  machines: machinesBox(inv, today),
  id: idBox(inv),
});
