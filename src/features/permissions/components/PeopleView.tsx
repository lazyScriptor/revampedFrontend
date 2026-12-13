import { useMemo, useState } from "react";
import { Box, Button, ButtonGroup, List, ListItemButton, MenuItem, Select, TextField, Typography } from "@mui/material";
import CheckOutlinedIcon from "@mui/icons-material/CheckOutlined";
import RemoveOutlinedIcon from "@mui/icons-material/RemoveOutlined";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { tk } from "@/i18n/marker";
import type { MatrixData, MatrixPermission, MatrixUser } from "../types";
import {
  effectiveForUser, filterPermissions, groupBlocks, overrideOf, personName, roleSet,
  type Action, type Base, type Draft, type Filters, type Ov,
} from "../model";
import { PermissionLabel, useLoc } from "./PermissionLabel";

const CHOICE_LABEL = {
  role: tk("permissionsPage.people.role"),
  grant: tk("permissionsPage.people.grant"),
  revoke: tk("permissionsPage.people.revoke"),
} as const;

interface Props {
  data: MatrixData;
  base: Base;
  draft: Draft;
  dispatch: (a: Action) => void;
  filters: Filters;
  userId: number | null;
  onUser: (id: number) => void;
  phone: boolean;
}

export const overrideCount = (base: Base, draft: Draft, userId: number, perms: MatrixPermission[]) =>
  perms.filter((p) => overrideOf(base, draft, userId, p.permission_id) !== null).length;

/** Pick a person, see what they end up with and why, and allow or deny single permissions for them. */
export default function PeopleView({ data, base, draft, dispatch, filters, userId, onUser, phone }: Props) {
  const { t } = useTranslation();
  const loc = useLoc();
  const [find, setFind] = useState("");
  const users = useMemo(
    () => data.users.filter((u) => !find.trim() || `${personName(u)} ${u.username}`.toLowerCase().includes(find.trim().toLowerCase())),
    [data.users, find],
  );
  const user: MatrixUser | undefined = data.users.find((u) => u.user_id === userId);

  const result = useMemo(
    () =>
      user
        ? effectiveForUser(user, data.permissions, (rid) => roleSet(base, draft, rid), (pid) => overrideOf(base, draft, user.user_id, pid))
        : null,
    [user, data.permissions, base, draft],
  );

  const shown = useMemo(
    () =>
      filterPermissions(data.permissions, filters, (p) => !filters.overridden || !user || overrideOf(base, draft, user.user_id, p.permission_id) !== null),
    [data.permissions, filters, user, base, draft],
  );
  const blocks = groupBlocks(shown, data.groups.map((g) => g.key));
  const admin = Boolean(user && result && [...result.values()][0]?.source === "admin");

  const describe = (e: ReturnType<typeof effectiveForUser> extends Map<number, infer V> ? V : never) => {
    if (e.source === "admin") return t("permissionsPage.people.fromAdmin");
    if (e.source === "grant") return t("permissionsPage.people.given");
    if (e.source === "revoke") return t("permissionsPage.people.taken");
    if (e.source === "role") return t("permissionsPage.people.fromRole", { roles: e.fromRoles.join(", ") });
    return t("permissionsPage.people.noAccess");
  };

  const personLabel = (u: MatrixUser) => {
    const n = overrideCount(base, draft, u.user_id, data.permissions);
    return `${personName(u)}${n ? ` · ${t("permissionsPage.people.overrides", { count: n })}` : ""}`;
  };

  const picker = phone ? (
    <Select
      size="small"
      fullWidth
      displayEmpty
      value={userId ?? ""}
      onChange={(e) => onUser(Number(e.target.value))}
      inputProps={{ "aria-label": t("permissionsPage.people.pick") }}
      sx={{ mb: 1 }}
    >
      <MenuItem value="" disabled>{t("permissionsPage.people.pick")}</MenuItem>
      {data.users.map((u) => (
        <MenuItem key={u.user_id} value={u.user_id}>{personLabel(u)}</MenuItem>
      ))}
    </Select>
  ) : (
    <Box sx={{ width: 260, flexShrink: 0, display: "flex", flexDirection: "column", minHeight: 0, border: 1, borderColor: "divider", borderRadius: 1 }}>
      <Box sx={{ p: 1 }}>
        <TextField size="small" fullWidth placeholder={t("permissionsPage.people.find")} value={find} onChange={(e) => setFind(e.target.value)} slotProps={{ htmlInput: { "aria-label": t("permissionsPage.people.find") } }} />
      </Box>
      <List dense disablePadding sx={{ overflowY: "auto", maxHeight: { md: "calc(100vh - 340px)" } }}>
        {users.map((u) => {
          const n = overrideCount(base, draft, u.user_id, data.permissions);
          return (
            <ListItemButton key={u.user_id} selected={u.user_id === userId} onClick={() => onUser(u.user_id)} sx={{ py: 0.75, alignItems: "flex-start", gap: 1 }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: 14, fontWeight: u.user_id === userId ? 600 : 400, overflowWrap: "anywhere" }}>{personName(u)}</Typography>
                <Typography sx={{ fontSize: 12, color: "text.secondary", overflowWrap: "anywhere" }}>{u.Roles.map((r) => r.role_name).join(", ") || t("permissionsPage.people.noRole")}</Typography>
              </Box>
              {n > 0 && (
                <Typography sx={{ fontSize: 12, fontWeight: 600, color: "primary.dark", fontVariantNumeric: "tabular-nums" }} aria-label={t("permissionsPage.people.overrides", { count: n })}>
                  {n}
                </Typography>
              )}
            </ListItemButton>
          );
        })}
        {!users.length && <Typography sx={{ p: 1.5, fontSize: 13, color: "text.secondary" }}>{t("permissionsPage.people.none")}</Typography>}
      </List>
    </Box>
  );

  const value = (p: MatrixPermission): "role" | "grant" | "revoke" => overrideOf(base, draft, user!.user_id, p.permission_id) ?? "role";
  const set = (p: MatrixPermission, v: "role" | "grant" | "revoke") => {
    const next: Ov = v === "role" ? null : v;
    dispatch({ type: "setOverride", base, userId: user!.user_id, permId: p.permission_id, value: next });
  };

  return (
    <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 1.5, minHeight: 0 }}>
      {picker}
      <Box sx={{ flex: 1, minWidth: 0, minHeight: 0 }}>
        {!user && <Typography sx={{ p: 2, color: "text.secondary", fontSize: 14 }}>{t("permissionsPage.people.pickHint")}</Typography>}
        {user && result && (
          <>
            <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, flexWrap: "wrap", mb: 1 }}>
              <Typography sx={{ fontSize: 16, fontWeight: 700 }}>{personName(user)}</Typography>
              <Typography sx={{ fontSize: 13, color: "text.secondary" }}>{user.Roles.map((r) => r.role_name).join(", ") || t("permissionsPage.people.noRole")}</Typography>
              <Button component={Link} to="/admin/users" size="small" sx={{ ml: "auto" }}>{t("permissionsPage.people.changeRoles")}</Button>
            </Box>
            {admin && <Typography sx={{ fontSize: 13, color: "text.secondary", mb: 1 }}>{t("permissionsPage.people.adminNote")}</Typography>}
            <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper", overflow: "hidden" }}>
              {blocks.map((b) => {
                const g = data.groups.find((x) => x.key === b.key)!;
                return (
                  <Box key={b.key}>
                    <Box sx={{ px: 1.5, py: 0.75, bgcolor: "action.hover", borderBottom: 1, borderColor: "divider" }}>
                      <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{loc.group(g)}</Typography>
                    </Box>
                    {b.perms.map((p) => {
                      const e = result.get(p.permission_id)!;
                      return (
                        <Box
                          key={p.permission_id}
                          sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(0,1fr) 230px 190px" }, alignItems: "center", gap: { xs: 0.25, md: 1 }, px: 1.5, py: 0.25, minHeight: 36, borderBottom: 1, borderColor: "divider" }}
                        >
                          <PermissionLabel p={p} />
                          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, minWidth: 0 }}>
                            {e.on ? <CheckOutlinedIcon sx={{ fontSize: 16, color: "success.main" }} aria-label={t("permissionsPage.people.allowed")} /> : <RemoveOutlinedIcon sx={{ fontSize: 16, color: "text.disabled" }} aria-label={t("permissionsPage.people.notAllowed")} />}
                            <Typography sx={{ fontSize: 13, color: e.source === "grant" || e.source === "revoke" ? "primary.dark" : "text.secondary", fontWeight: e.source === "grant" || e.source === "revoke" ? 600 : 400, overflowWrap: "anywhere" }}>
                              {describe(e)}
                            </Typography>
                          </Box>
                          <ButtonGroup size="small" disabled={admin} aria-label={t("permissionsPage.people.setFor", { permission: loc.perm(p) })} sx={{ justifySelf: { md: "end" }, mb: { xs: 0.5, md: 0 } }}>
                            {(["role", "grant", "revoke"] as const).map((v) => (
                              <Button
                                key={v}
                                variant={value(p) === v ? "contained" : "outlined"}
                                disableElevation
                                aria-pressed={value(p) === v}
                                color={v === "revoke" && value(p) === v ? "error" : "primary"}
                                onClick={() => set(p, v)}
                                sx={{ fontSize: 12, px: 1, minWidth: 0, minHeight: 28, fontWeight: value(p) === v ? 600 : 400 }}
                              >
                                {t(CHOICE_LABEL[v])}
                              </Button>
                            ))}
                          </ButtonGroup>
                        </Box>
                      );
                    })}
                  </Box>
                );
              })}
              {!blocks.length && <Typography sx={{ p: 2, fontSize: 14, color: "text.secondary" }}>{t("permissionsPage.noMatch")}</Typography>}
            </Box>
          </>
        )}
      </Box>
    </Box>
  );
}
