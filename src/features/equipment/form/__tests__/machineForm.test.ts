import { describe, expect, it } from "vitest";
import { EMPTY, chargeFor, exampleDays, firstNumber, guessGroup, monthsFromToday, namesOf, needsSinhala, problemsOf, rateOf, refusal, sameMachine, toCreate, toUpdate, valuesOf } from "../machineForm";

const v = (extra = {}) => ({ ...EMPTY, name: "Drill", groupId: 1, placeId: 9, price: 600, ...extra });
const checks = { manyPlaces: false, room: null, away: 0, editing: false, free: false };
const m = (extra = {}): any => ({ equipment_id: 5, equipment_name: "Drill - 8", serial_number: "EQ-8", category_id: 1, warehouse_id: 9, base_rental_price: "600.00", extra_daily_rate: "600.00", minimum_rental_days: 1, total_owned_qty: 1, available_qty: 0, is_bulk_item: 0, ...extra });
const t = (k: string, o?: any) => `${k}${o ? JSON.stringify(o) : ""}`;

describe("price", () => {
  it("one day: every day costs the same", () => {
    expect([1, 2, 3].map((d) => chargeFor(v(), d))).toEqual([600, 1200, 1800]);
  });
  it("250 for 5 days, then 50 a day", () => {
    const plank = v({ price: 250, days: 5 });
    expect(rateOf(plank)).toBe(50);
    expect(exampleDays(5).map((d) => chargeFor(plank, d))).toEqual([250, 300, 350, 500]);
  });
  it("never shows the same day twice", () => {
    for (let d = 1; d < 30; d++) expect(new Set(exampleDays(d)).size).toBe(4);
  });
  it("an own price for the days after is kept, also 0", () => {
    expect(chargeFor(v({ rate: 400 }), 3)).toBe(1400);
    expect(chargeFor(v({ rate: 0 }), 3)).toBe(600);
  });
});

describe("names", () => {
  it("numbers several machines, going on from a number that was typed", () => {
    expect(namesOf(v({ count: 3 }))).toEqual(["Drill - 1", "Drill - 2", "Drill - 3"]);
    expect(namesOf(v({ name: "Drill - 9", count: 2 }))).toEqual(["Drill - 9", "Drill - 10"]);
    expect(namesOf(v({ count: 50, together: true }))).toEqual(["Drill"]);
  });
  it("carries on after the ones already here", () => {
    expect(firstNumber("Drill", [m(), m({ equipment_name: "Drill - 3" }), m({ equipment_name: "Hammer - 20" })])).toBe(9);
    expect(firstNumber("Drill - 2", [m()])).toBe(2);
    expect(firstNumber("Drill", [])).toBe(1);
  });
  it("finds the one already here, but not when the typed number is new", () => {
    expect(sameMachine("drill", [m()])?.equipment_id).toBe(5);
    expect(sameMachine("Drill - 8", [m()])?.equipment_id).toBe(5);
    expect(sameMachine("Drill - 9", [m()])).toBeNull();
    expect(sameMachine("Drill bit", [m()])).toBeNull();
  });
  it("a Sinhala name needs no second one", () => {
    expect(needsSinhala(v())).toBe(true);
    expect(needsSinhala(v({ name: "ලෑලි" }))).toBe(false);
  });
  it("guesses the group from the name, the closest first", () => {
    const groups = [{ category_id: 1, category_name: "Drills" }, { category_id: 2, category_name: "Tools › Battery Drill" }, { category_id: 3, category_name: "Ladder" }];
    expect(guessGroup("Battery drill - 3", groups)).toBe(2);
    expect(guessGroup("Hilti drill", groups)).toBe(1);
    expect(guessGroup("Breaker", groups)).toBeNull();
    expect(guessGroup("", groups)).toBeNull();
  });
});

describe("what is still wrong", () => {
  it.each([
    [{}, {}, []],
    [{ name: " " }, {}, ["name"]],
    [{ groupId: null }, {}, ["group"]],
    [{ price: 0 }, {}, ["price"]],
    [{ price: 0 }, { free: true }, []],
    [{ count: 0 }, {}, ["count"]],
    [{ count: 51 }, {}, ["count"]],
    [{ count: 500, together: true }, {}, []],
    [{ count: 4 }, { room: 3 }, ["count"]],
    [{ count: 400, together: true }, { room: 1 }, []],
    [{ count: 3, together: true }, { editing: true, away: 4 }, ["count", "number"]],
    [{ placeId: null }, { manyPlaces: true }, ["place"]],
  ])("%j %j", (extra, c, fields) => {
    expect(Object.keys(problemsOf(v(extra), { ...checks, ...c }))).toEqual(fields);
  });
});

describe("what is sent", () => {
  it("several: numbered from the first, and the server gives the numbers", () => {
    expect(toCreate(v({ count: 3, number: "X1", nameSi: "ඩ්‍රිල්" }))).toMatchObject({ equipment_name: "Drill - 1", equipment_name_si: "ඩ්‍රිල් - 1", copies: 3, total_owned_qty: 1, is_bulk_item: false, serial_number: null });
  });
  it("together: one record with the count", () => {
    const out = toCreate(v({ count: 50, together: true }));
    expect(out).toMatchObject({ equipment_name: "Drill", total_owned_qty: 50, is_bulk_item: true });
    expect(out).not.toHaveProperty("copies");
  });
  it("a change sends only what changed, and nothing when nothing did", () => {
    const before = valuesOf(m());
    expect(toUpdate(before, before)).toEqual({});
    expect(toUpdate(before, { ...before, price: 700 })).toEqual({ base_rental_price: 700, extra_daily_rate: 700 });
    expect(toUpdate(before, { ...before, together: true, count: 4 })).toEqual({ is_bulk_item: true, total_owned_qty: 4 });
  });
  it("an own rate stays when the price changes", () => {
    const before = valuesOf(m({ extra_daily_rate: "400.00" }));
    expect(toUpdate(before, { ...before, price: 700 })).toEqual({ base_rental_price: 700 });
  });
});

it("says why the server refused, in plain words, at the right question", () => {
  expect(refusal({ status: 409, code: "number_taken", data: { data: { name: "Pump", removed: true } } }, t)).toEqual({ field: "number", words: 'machineForm.numberWas{"name":"Pump"}' });
  expect(refusal({ status: 400, code: "qty_below_out", data: { data: { out: 3, broken: 1 } } }, t)).toEqual({ field: "count", words: 'machineForm.tooFew{"count":4}' });
  expect(refusal({ status: 403, code: "plan_full" }, t).words).toBe("machineForm.planFull");
  expect(refusal({ status: 403 }, t).words).toBe("machineForm.notAllowed");
  expect(refusal({}, t).words).toBe("machineForm.noLine");
  expect(refusal({ status: 500, message: "Database Error" }, t).words).toBe("machineForm.notSaved");
});

it("months of guarantee stop at the month's last day", () => {
  expect(monthsFromToday(6, new Date(2026, 7, 31))).toBe("2027-02-28");
  expect(monthsFromToday(12, new Date(2027, 0, 2))).toBe("2028-01-02");
});
