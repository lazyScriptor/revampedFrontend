// All the permission-page logic that is not drawing: the draft, what a person ends up with,
// filters, presets and the save/undo plans. Pure functions so they are easy to test.
import type { MatrixData, MatrixPermission, MatrixPreset, MatrixRole, MatrixUser, OverrideKind } from "./types";

export type Ov = OverrideKind | null; // null = follow the role

export interface Base {
  roles: Map<number, Set<number>>;
  overrides: Map<number, Map<number, OverrideKind>>;
}

export interface Draft {
  /** only roles that were edited */
  roles: Record<number, Set<number>>;
  /** only people that were edited: permission id -> new override (null removes it) */
  overrides: Record<number, Record<number, Ov>>;
}

export const emptyDraft = (): Draft => ({ roles: {}, overrides: {} });

export const buildBase = (data: MatrixData): Base => {
  const roles = new Map<number, Set<number>>();
  for (const r of data.roles) roles.set(r.role_id, new Set(r.Permissions.map((p) => p.permission_id)));
  const overrides = new Map<number, Map<number, OverrideKind>>();
  for (const o of data.overrides) {
    if (!overrides.has(o.user_id)) overrides.set(o.user_id, new Map());
    overrides.get(o.user_id)!.set(o.permission_id, o.grant_type);
  }
  return { roles, overrides };
};

const sameSet = (a: Set<number>, b: Set<number>) => a.size === b.size && [...a].every((x) => b.has(x));

export const roleSet = (base: Base, draft: Draft, roleId: number): Set<number> =>
  draft.roles[roleId] ?? base.roles.get(roleId) ?? new Set();

export const overrideOf = (base: Base, draft: Draft, userId: number, permId: number): Ov => {
  const d = draft.overrides[userId];
  if (d && permId in d) return d[permId];
  return base.overrides.get(userId)?.get(permId) ?? null;
};

// ── draft edits ────────────────────────────────────────────────────────────────

export type Action =
  | { type: "setRole"; base: Base; roleId: number; ids: Iterable<number> }
  | { type: "toggle"; base: Base; roleId: number; permId: number }
  | { type: "setMany"; base: Base; roleId: number; permIds: number[]; on: boolean }
  | { type: "setOverride"; base: Base; userId: number; permId: number; value: Ov }
  | { type: "reset" };

const withRole = (state: Draft, base: Base, roleId: number, next: Set<number>): Draft => {
  const roles = { ...state.roles };
  if (sameSet(next, base.roles.get(roleId) ?? new Set())) delete roles[roleId];
  else roles[roleId] = next;
  return { ...state, roles };
};

export const draftReducer = (state: Draft, a: Action): Draft => {
  switch (a.type) {
    case "reset":
      return emptyDraft();
    case "setRole":
      return withRole(state, a.base, a.roleId, new Set(a.ids));
    case "toggle": {
      const next = new Set(roleSet(a.base, state, a.roleId));
      if (next.has(a.permId)) next.delete(a.permId);
      else next.add(a.permId);
      return withRole(state, a.base, a.roleId, next);
    }
    case "setMany": {
      const next = new Set(roleSet(a.base, state, a.roleId));
      for (const id of a.permIds) (a.on ? next.add(id) : next.delete(id));
      return withRole(state, a.base, a.roleId, next);
    }
    case "setOverride": {
      const mine = { ...(state.overrides[a.userId] ?? {}) };
      const was = a.base.overrides.get(a.userId)?.get(a.permId) ?? null;
      if (a.value === was) delete mine[a.permId];
      else mine[a.permId] = a.value;
      const overrides = { ...state.overrides };
      if (Object.keys(mine).length) overrides[a.userId] = mine;
      else delete overrides[a.userId];
      return { ...state, overrides };
    }
  }
};

export interface ChangeCount {
  total: number;
  roles: number;
  people: number;
}

export const countChanges = (base: Base, draft: Draft): ChangeCount => {
  let total = 0;
  for (const [id, set] of Object.entries(draft.roles)) {
    const was = base.roles.get(Number(id)) ?? new Set<number>();
    for (const x of set) if (!was.has(x)) total++;
    for (const x of was) if (!set.has(x)) total++;
  }
  for (const changes of Object.values(draft.overrides)) total += Object.keys(changes).length;
  return { total, roles: Object.keys(draft.roles).length, people: Object.keys(draft.overrides).length };
};

export interface SavePlan {
  roles: { roleId: number; permissionIds: number[] }[];
  users: { userId: number; changes: { permissionId: number; grantType: Ov }[] }[];
}

export const buildSavePlan = (draft: Draft): SavePlan => ({
  roles: Object.entries(draft.roles).map(([id, set]) => ({ roleId: Number(id), permissionIds: [...set].sort((a, b) => a - b) })),
  users: Object.entries(draft.overrides).map(([id, ch]) => ({
    userId: Number(id),
    changes: Object.entries(ch).map(([p, v]) => ({ permissionId: Number(p), grantType: v })),
  })),
});

/** The plan that puts things back as they were before the draft was saved. */
export const buildUndoPlan = (base: Base, draft: Draft): SavePlan => ({
  roles: Object.keys(draft.roles).map((id) => ({
    roleId: Number(id),
    permissionIds: [...(base.roles.get(Number(id)) ?? [])].sort((a, b) => a - b),
  })),
  users: Object.entries(draft.overrides).map(([id, ch]) => ({
    userId: Number(id),
    changes: Object.keys(ch).map((p) => ({ permissionId: Number(p), grantType: base.overrides.get(Number(id))?.get(Number(p)) ?? null })),
  })),
});

// ── what a person ends up with ────────────────────────────────────────────────

export type Source = "admin" | "role" | "grant" | "revoke" | "none";

export interface Effective {
  on: boolean;
  source: Source;
  /** names of the roles that give it */
  fromRoles: string[];
}

export const isAdminUser = (user: MatrixUser) => user.Roles.some((r) => Number(r.hierarchy_level) >= 100);

/**
 * Role permissions are added up across the person's roles, then a personal allow adds one and a
 * personal deny removes one. A deny beats the role; administrators have everything.
 */
export const effectiveForUser = (
  user: MatrixUser,
  perms: MatrixPermission[],
  getRoleSet: (roleId: number) => Set<number>,
  getOverride: (permId: number) => Ov,
): Map<number, Effective> => {
  const admin = isAdminUser(user);
  const out = new Map<number, Effective>();
  for (const p of perms) {
    if (admin) {
      out.set(p.permission_id, { on: true, source: "admin", fromRoles: [] });
      continue;
    }
    const fromRoles = user.Roles.filter((r) => getRoleSet(r.role_id).has(p.permission_id)).map((r) => r.role_name);
    const ov = getOverride(p.permission_id);
    if (ov === "revoke") out.set(p.permission_id, { on: false, source: "revoke", fromRoles });
    else if (ov === "grant") out.set(p.permission_id, { on: true, source: "grant", fromRoles });
    else if (fromRoles.length) out.set(p.permission_id, { on: true, source: "role", fromRoles });
    else out.set(p.permission_id, { on: false, source: "none", fromRoles });
  }
  return out;
};

// ── filters and groups ────────────────────────────────────────────────────────

export interface Filters {
  query: string;
  group: string; // "" = all
  risky: boolean;
  /** roles view: only rows that differ between the shown roles */
  differs: boolean;
  /** people view: only rows with a personal override */
  overridden: boolean;
}

export const noFilters: Filters = { query: "", group: "", risky: false, differs: false, overridden: false };

export const matchesQuery = (p: MatrixPermission, q: string) => {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return [p.label_en, p.label_si, p.description_en, p.description_si, p.permission_code].some((x) => (x ?? "").toLowerCase().includes(s));
};

export const filterPermissions = (perms: MatrixPermission[], f: Filters, extra?: (p: MatrixPermission) => boolean) =>
  perms.filter((p) => matchesQuery(p, f.query) && (!f.group || p.group === f.group) && (!f.risky || p.risk) && (!extra || extra(p)));

export type TriState = "all" | "some" | "none";

export const triState = (ids: number[], has: (id: number) => boolean): TriState => {
  if (!ids.length) return "none";
  const n = ids.filter(has).length;
  return n === 0 ? "none" : n === ids.length ? "all" : "some";
};

export interface GroupBlock {
  key: string;
  perms: MatrixPermission[];
}

export const groupBlocks = (perms: MatrixPermission[], groupOrder: string[]): GroupBlock[] => {
  const by = new Map<string, MatrixPermission[]>();
  for (const p of perms) {
    if (!by.has(p.group)) by.set(p.group, []);
    by.get(p.group)!.push(p);
  }
  return groupOrder.filter((k) => by.has(k)).map((k) => ({ key: k, perms: by.get(k)! }));
};

// ── presets ───────────────────────────────────────────────────────────────────

export const presetIds = (preset: MatrixPreset, perms: MatrixPermission[]): number[] => {
  const byCode = new Map(perms.map((p) => [p.permission_code, p.permission_id]));
  return preset.codes.map((c) => byCode.get(c)).filter((x): x is number => x !== undefined);
};

export const activeRoles = (roles: MatrixRole[]) => roles.filter((r) => r.is_active !== false);

/** Permissions on which two sets of results differ. */
export const differences = (perms: MatrixPermission[], a: (id: number) => boolean, b: (id: number) => boolean) =>
  perms.filter((p) => a(p.permission_id) !== b(p.permission_id));

export const personName = (u: MatrixUser) => [u.first_name, u.last_name].filter(Boolean).join(" ").trim() || u.username;
