import { describe, expect, it } from "vitest";
import { billStatus } from "../billStatus";

const TODAY = "2026-12-25";
const line = (over: Record<string, unknown> = {}) => ({
  line_id: 1,
  borrow_date: "2026-12-20",
  expected_return_date: "2026-12-28",
  track_overdue: true,
  borrow_quantity: 2,
  good_returned_qty: 0,
  defective_returned_qty: 0,
  line_status: "Active",
  locked_base_price: 500,
  locked_minimum_days: 1,
  locked_extra_daily_rate: 100,
  line_total_amount: 1000,
  ...over,
});
const bill = (over: Record<string, unknown> = {}) => ({
  invoice_id: 7,
  status: "Active",
  issued_date: "2026-12-20T03:00:00Z",
  sub_total: 1000,
  total_amount: 1000,
  id_card_status: 0,
  InvoiceLines: [line()],
  Payments: [] as unknown[],
  ...over,
});
const pay = (amount: number, date = "2026-12-21T05:00:00Z", over: Record<string, unknown> = {}) => ({ payment_id: Math.abs(amount), payment_amount: amount, payment_date: date, method: "Cash", ...over });
const of = (over: Record<string, unknown> = {}) => billStatus(bill(over), TODAY);

describe("money box", () => {
  it("owes what is not paid, and says when nothing was paid", () => {
    expect(of().money).toEqual({ state: "owes", amount: 1000, anyPayment: false, lastAt: "" });
  });
  it("is paid when nothing is owed, with the last payment's moment", () => {
    const money = of({ Payments: [pay(400, "2026-12-23T05:00:00Z"), pay(600, "2026-12-21T05:00:00Z")] }).money;
    expect(money).toEqual({ state: "paid", amount: 0, anyPayment: true, lastAt: "2026-12-23T05:00:00Z" });
  });
  it("gives back what was paid too much", () => {
    expect(of({ Payments: [pay(1500)] }).money).toMatchObject({ state: "refund", amount: 500 });
  });
  it("does not count cancelled payments, wherever the server puts them", () => {
    const inside = of({ Payments: [pay(1000, undefined, { is_voided: true })] }).money;
    const beside = of({ CancelledPayments: [pay(1000, "2026-12-22T05:00:00Z")] }).money;
    for (const money of [inside, beside]) expect(money).toEqual({ state: "owes", amount: 1000, anyPayment: false, lastAt: "" });
  });
});

describe("machines box", () => {
  it("shows what is outside, when it was given and when it is due", () => {
    expect(of().machines).toEqual({ state: "out", out: 2, total: 2, daysLate: 0, givenAt: "2026-12-20T03:00:00Z", due: "2026-12-28", backAt: "" });
  });
  it("is late once a tracked line passes its date", () => {
    expect(of({ InvoiceLines: [line({ expected_return_date: "2026-12-22" })] }).machines).toMatchObject({ state: "late", daysLate: 3, out: 2 });
  });
  it("never makes a line with no return date late", () => {
    const open = line({ track_overdue: false, expected_return_date: "2026-12-20" });
    expect(of({ InvoiceLines: [open] }).machines).toMatchObject({ state: "out", daysLate: 0, due: "" });
  });
  it("counts a part return", () => {
    const status = of({ InvoiceLines: [line({ borrow_quantity: 5, good_returned_qty: 2, defective_returned_qty: 1 })] });
    expect(status.machines).toMatchObject({ state: "out", out: 2, total: 5 });
  });
  it("is all back with the moment of the last return", () => {
    const done = line({ line_status: "Returned", good_returned_qty: 2, actual_return_date: "2026-12-23" });
    const trace = { event_action: "RETURN_PROCESSED", createdAt: "2026-12-23T09:00:00Z", state_payload: { lines_returned: [{ line_id: 1, good_qty: 2 }] } };
    expect(of({ InvoiceLines: [done], InvoiceTraces: [trace] }).machines).toMatchObject({ state: "back", out: 0, backAt: "2026-12-23T09:00:00Z" });
    expect(of({ InvoiceLines: [done] }).machines).toMatchObject({ state: "back", backAt: "2026-12-23" });
  });
  it("uses the basket for a bill with goods only", () => {
    expect(of({ bill_kind: "sale", InvoiceLines: [] }).machines).toMatchObject({ state: "goods", givenAt: "2026-12-20T03:00:00Z" });
  });
  it("still answers for machines on a mixed bill", () => {
    expect(of({ bill_kind: "mixed", SaleLines: [{ sale_line_id: 1 }] }).machines.state).toBe("out");
  });
  it("says nothing when the bill's lines are not known", () => {
    expect(of({ InvoiceLines: undefined }).machines.state).toBe("none");
  });
});

describe("ID card box", () => {
  it("has it while kept; an old bill without a type is an ID card", () => {
    expect(of({ id_card_status: 1 }).id).toEqual({ state: "held", type: "nic", returnedAt: "" });
    expect(of({ id_card_status: 1, held_document_type: "passport" }).id.type).toBe("passport");
  });
  it("is given back with the date when there is one, and without when there is none", () => {
    expect(of({ held_document_type: "nic", document_returned_at: "2026-12-24T04:00:00Z" }).id).toMatchObject({ state: "back", returnedAt: "2026-12-24T04:00:00Z" });
    expect(of({ held_document_type: "driving_licence" }).id).toMatchObject({ state: "back", returnedAt: "" });
    expect(of({ InvoiceTraces: [{ event_action: "ID_RELEASED" }] }).id).toMatchObject({ state: "back", returnedAt: "" });
  });
  it("is grey when none was ever kept", () => {
    expect(of().id).toEqual({ state: "none", type: null, returnedAt: "" });
  });
});
