/**
 * The settlement data layer against replies captured from the real server
 * (customerSettlementService on a local copy, names / phones / NICs replaced).
 * See __fixtures__/settlementServerReplies.json.
 */
import { describe, expect, it } from "vitest";
import replies from "./__fixtures__/settlementServerReplies.json";
import {
  conflictPreviewOf,
  normalizeOpenBills,
  normalizeOverview,
  normalizePreview,
  normalizeSaved,
  unwrapBody,
} from "../api/normalizeSettlement";
import { cleanRequest } from "../api/settlementApi";
import { shareMoney, splitEvenly } from "../lib/shareMoney";

const R = replies as any;
const customers = ["c17", "c15", "c4", "c24"] as const;

/** Every leaf is a real value: no undefined, no NaN. */
const assertClean = (value: unknown, path = "$") => {
  if (value === undefined) throw new Error(`${path} is undefined`);
  if (typeof value === "number" && !Number.isFinite(value)) throw new Error(`${path} is ${value}`);
  if (Array.isArray(value)) value.forEach((v, i) => assertClean(v, `${path}[${i}]`));
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) assertClean(v, `${path}.${k}`);
};

const previewsOf = (c: any) =>
  Object.entries(c)
    .filter(([k]) => k.startsWith("preview"))
    .map(([k, v]: [string, any]) => ({ name: k, request: v.request ?? {}, reply: v.reply ?? v }));

describe("normalizeSettlement on captured server replies", () => {
  it("unwraps the { status, data } body once and leaves a bare payload alone", () => {
    expect(unwrapBody({ status: "success", data: R.c17.overview })).toBe(R.c17.overview);
    expect(unwrapBody(R.c17.overview)).toEqual(R.c17.overview);
  });

  it.each(customers)("%s: overview, open bills, previews have no undefined or NaN", (c) => {
    const ov = normalizeOverview(R[c].overview);
    assertClean(ov);
    expect(ov.summary.machines_out_count).toBe(ov.machines_bar.reduce((s, m) => s + m.units_out, 0));
    const ob = normalizeOpenBills(R[c].openBills);
    assertClean(ob);
    for (const p of previewsOf(R[c])) assertClean(normalizePreview(p.reply));
  });

  it("open bills: machine counts read the server's units_out / borrow_quantity (not 'undefined')", () => {
    const ob = normalizeOpenBills(R.c17.openBills);
    const raw = R.c17.openBills.bills[0].machine_counts[0];
    const m = ob.bills[0].machine_counts[0];
    expect(m.units_out).toBe(raw.units_out);
    expect(m.borrow_quantity).toBe(raw.borrow_quantity);
    expect(typeof m.is_bulk_item).toBe("boolean");
    expect(m.expected_return_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("overview: last payment reads payment_amount / payment_date", () => {
    const withPayment = customers.map((c) => R[c].overview).find((o) => o.summary.last_payment);
    expect(withPayment).toBeTruthy();
    const ov = normalizeOverview(withPayment);
    expect(ov.summary.last_payment!.amount).toBe(withPayment.summary.last_payment.payment_amount);
    expect(ov.summary.last_payment!.date).toBe(withPayment.summary.last_payment.payment_date);
  });

  it("preview bills: before/after figures, payment, owed_now and the changes list", () => {
    const raw = R.c17.previewReturnsPart.reply;
    const p = normalizePreview(raw);
    const rawBill = raw.bills.find((b: any) => b.changes.returned_qty > 0);
    const bill = p.bills.find((b) => b.invoice_id === rawBill.invoice_id)!;
    expect(bill.before.total).toBe(rawBill.before.total_amount);
    expect(bill.after.paid).toBe(rawBill.after.amount_paid);
    expect(bill.after.machines_out).toBe(rawBill.after.machines_out_count);
    expect(bill.payment_applied).toBe(rawBill.changes.payment_applied);
    expect(bill.owed_now).toBe(rawBill.after.balance + rawBill.changes.payment_applied);
    expect(bill.changes.map((c) => c.kind)).toEqual(expect.arrayContaining(["return", "damaged", "late_fee", "payment"]));
    // lines: every rental line of the bill, with today's returns
    expect(bill.lines.length).toBe(rawBill.lines.length);
    expect(bill.lines.reduce((s, l) => s + l.returned_qty, 0)).toBe(rawBill.changes.returned_qty);
    expect(p.totals.late_fees_added).toBe(raw.totals.total_late_fees);
    expect(p.totals.discount_total).toBe(raw.totals.total_discount);
  });

  it("owed_now includes charges added by returns (pay-everything is not owed_before)", () => {
    const p = normalizePreview(R.c17.previewReturnsPart.reply);
    expect(p.totals.owed_now).toBe(p.totals.owed_after + p.bills.reduce((s, b) => s + b.payment_applied, 0));
    if (p.totals.late_fees_added > 0) expect(p.totals.owed_now).toBeGreaterThanOrEqual(p.totals.owed_before);
  });

  it("discount reason and wallet/method allocations appear as labelled changes", () => {
    const p = normalizePreview(R.c17.previewDiscount.reply);
    const b = p.bills.find((x) => x.discount_added > 0)!;
    expect(b.discount_reason_en).toBeTruthy();
    expect(b.changes.find((c) => c.kind === "discount")!.amount).toBe(1000);
    const methods = p.bills.flatMap((x) => x.allocations.map((a) => a.method));
    expect(methods).toEqual(expect.arrayContaining(["Card", "Cash"]));
  });

  it("saved settlement and the stored settlement keep the id, the time and the same bills", () => {
    const s = normalizeSaved(R.c17.saved);
    assertClean(s);
    expect(s.settlement_id).toBeGreaterThan(0);
    expect(s.preview_version).toBe(R.c17.saved.preview_version);
    const stored = normalizeSaved(R.c17.savedSettlement);
    expect(stored.settlement_id).toBe(s.settlement_id);
    expect(stored.bills.map((b) => b.owed_now)).toEqual(s.bills.map((b) => b.owed_now));
  });

  it("409 settlement_changed: finds the fresh preview where api.ts puts it", () => {
    const err = Object.assign(new Error("changed"), { status: 409, code: "settlement_changed", data: R.c17.conflict409 });
    const p = conflictPreviewOf(err);
    expect(p).not.toBeNull();
    expect(p!.preview_version).toBe(R.c17.conflict409.data.preview.preview_version);
    expect(conflictPreviewOf(Object.assign(new Error("x"), { status: 400 }))).toBeNull();
  });
});

describe("shareMoney mirrors the server's payment sharing", () => {
  const all = customers.flatMap((c) => previewsOf(R[c]).map((p) => ({ ...p, c })));
  const withMoney = all.filter((p) => (p.request.payments?.length ?? 0) > 0);

  it("there are captured previews with money to check against", () => {
    expect(withMoney.length).toBeGreaterThanOrEqual(6);
  });

  it.each(withMoney.map((p) => [`${p.c}.${p.name}`, p] as const))("%s: equals payment_applied for every bill", (_n, p) => {
    const preview = normalizePreview(p.reply);
    const pool = p.request.payments.reduce((s: number, x: any) => s + x.amount, 0) + (p.request.use_wallet_amount ?? 0);
    const res = shareMoney(preview.bills, pool, p.request.bill_amounts ?? {});
    for (const b of preview.bills) expect(res.applied.get(b.invoice_id)).toBe(b.payment_applied);
    expect(res.leftover).toBe(preview.totals.leftover_amount);
  });

  it("fixed amounts first, never above the bill or the pool; cents stay exact", () => {
    const bills = [
      { invoice_id: 1, owed_now: 100.1 },
      { invoice_id: 2, owed_now: 50.2 },
      { invoice_id: 3, owed_now: 10 },
    ];
    const r = shareMoney(bills, 120.35, { 3: 99 });
    expect([...r.applied.entries()]).toEqual([
      [3, 10],
      [1, 100.1],
      [2, 10.25],
    ]);
    expect(r.leftover).toBe(0);
    expect(shareMoney(bills, 500, {}).leftover).toBe(339.7);
    expect(shareMoney(bills, Number.NaN, {}).total_applied).toBe(0);
  });

  it("split evenly gives equal shares, filling small bills first", () => {
    const out = splitEvenly(
      [
        { invoice_id: 1, owed_now: 1000 },
        { invoice_id: 2, owed_now: 100 },
        { invoice_id: 3, owed_now: 1000 },
      ],
      901,
    );
    expect(out).toEqual({ 2: 100, 1: 400.5, 3: 400.5 });
  });
});

describe("cleanRequest never sends NaN or null amounts", () => {
  it("drops empty and broken amounts", () => {
    const out = cleanRequest({
      payments: [
        { amount: Number.NaN, method: "Cash" },
        { amount: 0, method: "Card" },
        { amount: 1500.456, method: "Cash" },
      ],
      bill_amounts: { 1: Number.NaN, 2: 0, 3: 200 },
      returns: [{ equipment_id: 1, qty: 0, damaged_qty: 0 }],
      use_wallet_amount: Number.NaN,
      discounts: [{ invoice_id: 1, amount: Number.NaN, reason: { key: "x" } }],
    });
    expect(out).toEqual({ payments: [{ amount: 1500.46, method: "Cash" }], bill_amounts: { 2: 0, 3: 200 } });
    expect(JSON.stringify(out)).not.toMatch(/null|NaN/);
  });
});

describe("paper colours, typing and currency", () => {
  const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = ([r, g, b]: number[]) =>
    [r, g, b]
      .map((c) => c / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const over = (fg: number[], a: number, bg = [255, 255, 255]) => fg.map((c, i) => c * a + bg[i] * (1 - a));
  const contrast = (a: number[], b: number[]) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };

  it("green text on a paid-in-full sheet keeps at least 4.5:1; ink stays readable on today's fill", async () => {
    const { createAppTheme } = await import("@/app/theme");
    const { PAID_FILL_ALPHA } = await import("../components/paper/BillPaper");
    const t = createAppTheme();
    const greenSheet = over(hex(t.palette.success.main), PAID_FILL_ALPHA);
    expect(contrast(hex(t.palette.success.dark), greenSheet)).toBeGreaterThanOrEqual(4.5);
    const water = over(hex(t.palette.primary.main), 0.3);
    expect(contrast(hex(t.palette.text.secondary), water)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hex(t.palette.text.primary), water)).toBeGreaterThanOrEqual(4.5);
  });

  it("groups the amount while typing and keeps the caret after the same digit", async () => {
    const { groupTyping } = await import("../lib/format");
    expect(groupTyping("12000", 5)).toEqual({ text: "12,000", caret: 6 });
    expect(groupTyping("1,2345", 6)).toEqual({ text: "12,345", caret: 6 });
    expect(groupTyping("12,0005", 3)).toEqual({ text: "120,005", caret: 2 });
    expect(groupTyping("1234.567", 8).text).toBe("1,234.56");
    expect(groupTyping("1234.", 5).text).toBe("1,234.");
    expect(groupTyping("abc", 3).text).toBe("");
  });

  it("one currency mark per language", async () => {
    const { fmtLkr } = await import("../lib/format");
    expect(fmtLkr(12500, "si")).toBe("රු. 12,500");
    expect(fmtLkr(12500, "en")).toBe("Rs 12,500");
  });

  it("unused days come off and the money to give back is kept", () => {
    const p = normalizePreview({
      bills: [{ invoice_id: 7, changed: true, before: { total: 1050, paid: 1050 }, after: { total: 600, paid: 1050, balance: 0, give_back: 450 }, changes: { early_credit: 450 } }],
      totals: { give_back: 450 },
    } as any);
    expect(p.totals.give_back).toBe(450);
    expect(p.bills[0]).toMatchObject({ early_credit: 450, after: { give_back: 450 } });
    expect(p.bills[0].changes).toContainEqual({ kind: "early", amount: 450 });
  });
});
