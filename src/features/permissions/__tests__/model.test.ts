import { describe, expect, it } from "vitest";
import shop from "./fixtures/matrix-shop-5-roles.json";
import type { MatrixData } from "../types";
import {
  buildBase, buildSavePlan, buildUndoPlan, countChanges, draftReducer, effectiveForUser, emptyDraft, filterPermissions,
  noFilters, overrideOf, presetIds, roleSet, triState, type Draft,
} from "../model";

const data = shop.data as unknown as MatrixData;
const base = buildBase(data);
const id = (code: string) => data.permissions.find((p) => p.permission_code === code)!.permission_id;
const role = (name: string) => data.roles.find((r) => r.role_name === name)!;
const user = (roleName: string) => data.users.find((u) => u.Roles.some((r) => r.role_name === roleName) && u.user_id !== 8)!;

describe("catalogue reply", () => {
  it("is in catalogue order with groups, both languages and a place for unknown codes", () => {
    const orders = data.permissions.map((p) => p.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(data.permissions.every((p) => p.label_en && p.label_si && p.group)).toBe(true);
    expect(data.groups.map((g) => g.key)).toContain("other");
    expect(data.permissions.find((p) => p.permission_code === "invoice:delete:any")?.risk).toBe(true);
  });
});

describe("what a person ends up with", () => {
  const perms = data.permissions;
  const eff = (u: (typeof data.users)[number], draft: Draft = emptyDraft()) =>
    effectiveForUser(u, perms, (rid) => roleSet(base, draft, rid), (pid) => overrideOf(base, draft, u.user_id, pid));

  it("adds up role permissions", () => {
    const u = user("Inventory Manager");
    const inv = role("Inventory Manager");
    for (const p of inv.Permissions) expect(eff(u).get(p.permission_id)?.on).toBe(true);
    expect(eff(u).get(id("invoice:delete:any"))).toMatchObject({ on: false, source: "none" });
  });

  it("an allow adds a permission the role lacks", () => {
    const u = user("Inventory Manager");
    const draft = draftReducer(emptyDraft(), { type: "setOverride", base, userId: u.user_id, permId: id("invoice:delete:any"), value: "grant" });
    expect(eff(u, draft).get(id("invoice:delete:any"))).toMatchObject({ on: true, source: "grant" });
  });

  it("a deny beats the role", () => {
    const u = user("Inventory Manager");
    const held = role("Inventory Manager").Permissions[0].permission_id;
    const draft = draftReducer(emptyDraft(), { type: "setOverride", base, userId: u.user_id, permId: held, value: "revoke" });
    expect(eff(u, draft).get(held)).toMatchObject({ on: false, source: "revoke" });
  });

  it("follows the role again when the override is cleared", () => {
    const u = user("Inventory Manager");
    const held = role("Inventory Manager").Permissions[0].permission_id;
    let d = draftReducer(emptyDraft(), { type: "setOverride", base, userId: u.user_id, permId: held, value: "revoke" });
    d = draftReducer(d, { type: "setOverride", base, userId: u.user_id, permId: held, value: null });
    expect(d.overrides).toEqual({});
    expect(eff(u, d).get(held)?.on).toBe(true);
  });

  it("a role edit in the draft shows straight away", () => {
    const u = user("Technician");
    const p = id("invoice:delete:any");
    const d = draftReducer(emptyDraft(), { type: "toggle", base, roleId: role("Technician").role_id, permId: p });
    expect(eff(u, d).get(p)).toMatchObject({ on: true, source: "role", fromRoles: ["Technician"] });
  });

  it("administrators have everything whatever the overrides say", () => {
    const admin = data.users.find((u) => u.Roles.some((r) => r.hierarchy_level >= 100))!;
    const d = draftReducer(emptyDraft(), { type: "setOverride", base, userId: admin.user_id, permId: id("invoice:view"), value: "revoke" });
    expect([...eff(admin, d).values()].every((e) => e.on && e.source === "admin")).toBe(true);
  });

  it("reads the personal changes the shop already has", () => {
    // the real shop gives one person inventory_permission and takes accounting:export_excel away
    expect(overrideOf(base, emptyDraft(), 8, id("inventory_permission"))).toBe("grant");
    expect(overrideOf(base, emptyDraft(), 8, id("accounting:export_excel"))).toBe("revoke");
  });
});

describe("the draft", () => {
  const tech = role("Technician");
  const p = id("invoice:delete:any");

  it("ticking changes the draft, not the saved state, and ticking back clears it", () => {
    let d = draftReducer(emptyDraft(), { type: "toggle", base, roleId: tech.role_id, permId: p });
    expect(roleSet(base, d, tech.role_id).has(p)).toBe(true);
    expect(base.roles.get(tech.role_id)!.has(p)).toBe(false);
    expect(countChanges(base, d)).toEqual({ total: 1, roles: 1, people: 0 });
    d = draftReducer(d, { type: "toggle", base, roleId: tech.role_id, permId: p });
    expect(d).toEqual(emptyDraft());
    expect(countChanges(base, d).total).toBe(0);
  });

  it("a group tick sets many at once and tri-state follows", () => {
    const ids = data.permissions.filter((x) => x.group === "bills").map((x) => x.permission_id);
    const d = draftReducer(emptyDraft(), { type: "setMany", base, roleId: tech.role_id, permIds: ids, on: true });
    expect(triState(ids, (x) => roleSet(base, d, tech.role_id).has(x))).toBe("all");
    const d2 = draftReducer(d, { type: "toggle", base, roleId: tech.role_id, permId: ids[0] });
    expect(triState(ids, (x) => roleSet(base, d2, tech.role_id).has(x))).toBe("some");
    expect(triState(ids, () => false)).toBe("none");
  });

  it("discard empties the draft", () => {
    const d = draftReducer(emptyDraft(), { type: "toggle", base, roleId: tech.role_id, permId: p });
    expect(draftReducer(d, { type: "reset" })).toEqual(emptyDraft());
  });

  it("save sends one entry per changed role and person; undo restores what was there", () => {
    let d = draftReducer(emptyDraft(), { type: "toggle", base, roleId: tech.role_id, permId: p });
    d = draftReducer(d, { type: "setOverride", base, userId: 8, permId: id("accounting:export_excel"), value: null });
    d = draftReducer(d, { type: "setOverride", base, userId: 18, permId: p, value: "grant" });
    const plan = buildSavePlan(d);
    expect(plan.roles).toHaveLength(1);
    expect(plan.roles[0].permissionIds).toContain(p);
    expect(plan.users.map((u) => u.userId).sort((a, b) => a - b)).toEqual([8, 18]);
    const undo = buildUndoPlan(base, d);
    expect(undo.roles[0].permissionIds).not.toContain(p);
    expect(undo.roles[0].permissionIds).toEqual([...base.roles.get(tech.role_id)!].sort((a, b) => a - b));
    expect(undo.users.find((u) => u.userId === 8)!.changes).toEqual([{ permissionId: id("accounting:export_excel"), grantType: "revoke" }]);
    expect(undo.users.find((u) => u.userId === 18)!.changes).toEqual([{ permissionId: p, grantType: null }]);
  });

  it("a preset only fills the draft", () => {
    const preset = data.presets.find((x) => x.key === "cashier")!;
    const ids = presetIds(preset, data.permissions);
    expect(ids.length).toBe(preset.codes.length);
    const d = draftReducer(emptyDraft(), { type: "setRole", base, roleId: tech.role_id, ids });
    expect(roleSet(base, d, tech.role_id).size).toBe(ids.length);
    expect(base.roles.get(tech.role_id)!.size).toBe(tech.Permissions.length);
  });
});

describe("filters", () => {
  it("search matches label, description and code in either language", () => {
    const byCode = filterPermissions(data.permissions, { ...noFilters, query: "delete:any" });
    expect(byCode.map((x) => x.permission_code)).toContain("invoice:delete:any");
    const bySinhala = filterPermissions(data.permissions, { ...noFilters, query: "මකන්න" });
    expect(bySinhala.length).toBeGreaterThan(2);
    const risky = filterPermissions(data.permissions, { ...noFilters, risky: true });
    expect(risky.every((x) => x.risk)).toBe(true);
    expect(filterPermissions(data.permissions, { ...noFilters, group: "locker" }).map((x) => x.permission_code).sort()).toEqual(["locker:count", "locker:manage"]);
  });
});
