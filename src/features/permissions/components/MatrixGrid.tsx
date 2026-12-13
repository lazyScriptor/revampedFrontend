import { useMemo, useRef, useState } from "react";
import { Box, Checkbox, IconButton, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import { useTranslation } from "react-i18next";
import type { MatrixGroup, MatrixPermission, MatrixRole } from "../types";
import { groupBlocks, roleSet, triState, type Base, type Draft, type Action } from "../model";
import { PermissionLabel, useLoc } from "./PermissionLabel";

const FIRST_COL = 320;
const ROLE_COL = 124;
const PHONE_ROLE_COL = 64;

interface Props {
  base: Base;
  draft: Draft;
  dispatch: (a: Action) => void;
  columns: MatrixRole[];
  perms: MatrixPermission[];
  groups: MatrixGroup[];
  /** one role, no sideways scroll */
  phone?: boolean;
  /** collapsed groups are ignored while this is true (a search is active) */
  forceOpen?: boolean;
  onRoleMenu: (role: MatrixRole, anchor: HTMLElement) => void;
}

type Row = { kind: "group"; key: string; ids: number[]; label: MatrixGroup } | { kind: "perm"; p: MatrixPermission };

/**
 * Roles matrix: permissions down the side in collapsible groups, roles across. Ticks go to the draft,
 * never straight to the server. Arrow keys move between boxes; Space ticks.
 */
export default function MatrixGrid({ base, draft, dispatch, columns, perms, groups, phone, forceOpen, onRoleMenu }: Props) {
  const { t } = useTranslation();
  const loc = useLoc();
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const box = useRef<HTMLDivElement>(null);
  const colW = phone ? PHONE_ROLE_COL : ROLE_COL;

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    for (const b of groupBlocks(perms, groups.map((g) => g.key))) {
      const label = groups.find((g) => g.key === b.key)!;
      out.push({ kind: "group", key: b.key, ids: b.perms.map((p) => p.permission_id), label });
      if (forceOpen || !collapsed.has(b.key)) for (const p of b.perms) out.push({ kind: "perm", p });
    }
    return out;
  }, [perms, groups, collapsed, forceOpen]);

  const template = `${phone ? "minmax(0,1fr)" : `${FIRST_COL}px`} repeat(${columns.length}, ${colW}px)`;
  const minWidth = phone ? undefined : FIRST_COL + columns.length * colW;

  const toggleGroup = (key: string) =>
    setCollapsed((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });

  const onKeyDown = (e: React.KeyboardEvent) => {
    const el = e.target as HTMLInputElement;
    const cell = el?.dataset?.cell;
    if (!cell || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    let [r, c] = cell.split(":").map(Number);
    const dr = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    const dc = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    for (let i = 0; i < 200; i++) {
      r += dr;
      c += dc;
      if (r < 0 || r >= rows.length || c < 0 || c >= columns.length) return;
      const next = box.current?.querySelector<HTMLInputElement>(`input[data-cell="${r}:${c}"]`);
      if (next && !next.disabled) {
        next.focus();
        return;
      }
    }
  };

  const stickyCell = { position: "sticky", left: 0, zIndex: 1 } as const;

  if (!columns.length) return null;

  return (
    <Box
      ref={box}
      onKeyDown={onKeyDown}
      role="group"
      aria-label={t("permissionsPage.matrixLabel")}
      sx={{ overflow: phone ? "visible" : "auto", maxHeight: phone ? undefined : { md: "calc(100vh - 250px)" }, minHeight: 0, border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}
    >
      <Box sx={{ minWidth }}>
        {/* header: role names */}
        <Box sx={{ display: "grid", gridTemplateColumns: template, position: "sticky", top: 0, zIndex: 3, bgcolor: "background.paper", borderBottom: 1, borderColor: "divider" }}>
          <Box sx={{ ...stickyCell, zIndex: 4, bgcolor: "background.paper", p: 1, display: "flex", alignItems: "flex-end" }}>
            <Typography sx={{ fontSize: 12, fontWeight: 600, color: "text.secondary" }}>{t("permissionsPage.permission")}</Typography>
          </Box>
          {columns.map((r) => (
            <Box key={r.role_id} sx={{ p: 0.5, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", minWidth: 0 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.25, maxWidth: "100%" }}>
                {r.is_admin && (
                  <Tooltip title={t("permissionsPage.adminLocked")} enterTouchDelay={0}>
                    <LockOutlinedIcon aria-label={t("permissionsPage.adminLocked")} role="img" sx={{ fontSize: 14, color: "text.secondary" }} />
                  </Tooltip>
                )}
                <Typography sx={{ fontSize: 13, fontWeight: 600, lineHeight: 1.25, overflowWrap: "anywhere" }}>{r.role_name}</Typography>
                {!phone && (
                  <IconButton size="small" aria-label={t("permissionsPage.roleMenu", { role: r.role_name })} onClick={(e) => onRoleMenu(r, e.currentTarget)} sx={{ p: 0.25 }}>
                    <MoreVertIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                )}
              </Box>
              <Typography sx={{ fontSize: 11, color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>
                {t("permissionsPage.peopleCount", { count: r.user_count })}
              </Typography>
            </Box>
          ))}
        </Box>

        {rows.map((row, ri) => {
          if (row.kind === "group") {
            const open = forceOpen || !collapsed.has(row.key);
            return (
              <Box key={`g-${row.key}`} sx={{ display: "grid", gridTemplateColumns: template, bgcolor: "surface.muted", borderBottom: 1, borderColor: "divider", alignItems: "center", minHeight: 36 }}>
                <Box sx={{ ...stickyCell, bgcolor: "inherit", display: "flex", alignItems: "center", pl: 0.5, minWidth: 0 }}>
                  <IconButton size="small" aria-expanded={open} aria-label={t(open ? "permissionsPage.collapse" : "permissionsPage.expand", { group: loc.group(row.label) })} onClick={() => toggleGroup(row.key)} disabled={forceOpen}>
                    {open ? <ExpandMoreIcon fontSize="small" /> : <ChevronRightIcon fontSize="small" />}
                  </IconButton>
                  <Typography sx={{ fontSize: 14, fontWeight: 700, overflowWrap: "anywhere" }}>{loc.group(row.label)}</Typography>
                  <Typography sx={{ ml: 0.75, fontSize: 12, color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>{row.ids.length}</Typography>
                </Box>
                {columns.map((r, ci) => {
                  const set = roleSet(base, draft, r.role_id);
                  const st = r.is_admin ? "all" : triState(row.ids, (id) => set.has(id));
                  return (
                    <Box key={r.role_id} sx={{ display: "flex", justifyContent: "center" }}>
                      <Checkbox
                        size="small"
                        sx={{ p: "6px" }}
                        checked={st === "all"}
                        indeterminate={st === "some"}
                        disabled={r.is_admin}
                        slotProps={{ input: { "data-cell": `${ri}:${ci}`, "aria-label": t("permissionsPage.groupCheck", { role: r.role_name, group: loc.group(row.label) }) } as any }}
                        onChange={() => dispatch({ type: "setMany", base, roleId: r.role_id, permIds: row.ids, on: st !== "all" })}
                      />
                    </Box>
                  );
                })}
              </Box>
            );
          }
          const { p } = row;
          return (
            <Box key={p.permission_id} sx={{ display: "grid", gridTemplateColumns: template, borderBottom: 1, borderColor: "divider", alignItems: "center", minHeight: 36, bgcolor: "background.paper", "&:hover": { bgcolor: "surface.muted" } }}>
              <Box sx={{ ...stickyCell, bgcolor: "inherit", pl: 4.5, pr: 1, minWidth: 0 }}>
                <PermissionLabel p={p} />
              </Box>
              {columns.map((r, ci) => {
                const on = r.is_admin || roleSet(base, draft, r.role_id).has(p.permission_id);
                const was = r.is_admin || (base.roles.get(r.role_id)?.has(p.permission_id) ?? false);
                return (
                  <Box key={r.role_id} sx={(th) => ({ display: "flex", justifyContent: "center", alignSelf: "stretch", alignItems: "center", bgcolor: on !== was ? alpha(th.palette.primary.main, 0.16) : undefined })}>
                    <Checkbox
                      size="small"
                      sx={{ p: "6px" }}
                      checked={on}
                      disabled={r.is_admin}
                      slotProps={{ input: { "data-cell": `${ri}:${ci}`, "aria-label": t("permissionsPage.cellCheck", { role: r.role_name, permission: loc.perm(p) }) } as any }}
                      onChange={() => dispatch({ type: "toggle", base, roleId: r.role_id, permId: p.permission_id })}
                    />
                  </Box>
                );
              })}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
