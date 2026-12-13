import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import {
  Alert, Box, Button, Checkbox, Divider, FormControl, FormControlLabel, InputAdornment, ListSubheader, Menu, MenuItem,
  Select, TextField, ToggleButton, ToggleButtonGroup, Typography, useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import { useTranslation } from "react-i18next";
import { tk } from "@/i18n/marker";
import { GearGridLoader } from "@/components/ui/GearGridLoader";
import { useToast } from "@/components/ui/AppToast";
import { useConfirmDialog } from "@/components/ui/ConfirmDialog";
import { roleApi } from "@/features/admin/api/admin.api";
import RoleFormDrawer from "@/features/admin/components/RoleFormDrawer";
import type { MatrixPermission, MatrixRole } from "./types";
import {
  activeRoles, buildBase, buildSavePlan, buildUndoPlan, countChanges, draftReducer, emptyDraft, filterPermissions,
  noFilters, presetIds, roleSet, type Filters, type SavePlan,
} from "./model";
import { cloneRole, createRole, sendPlan, useRefreshMatrix, usePermissionMatrix } from "./usePermissionData";
import MatrixGrid from "./components/MatrixGrid";
import PeopleView from "./components/PeopleView";
import CompareView from "./components/CompareView";
import SaveBar from "./components/SaveBar";
import NewRoleDialog, { type StartFrom } from "./components/NewRoleDialog";
import { useLoc } from "./components/PermissionLabel";

type View = "roles" | "people" | "compare";

const VIEW_LABEL: Record<View, string> = {
  roles: tk("permissionsPage.views.roles"),
  people: tk("permissionsPage.views.people"),
  compare: tk("permissionsPage.views.compare"),
};

const errText = (e: unknown) => (e as any)?.response?.data?.message || (e as Error)?.message || String(e);

export default function PermissionsPage() {
  const { t } = useTranslation();
  const theme = useTheme();
  const loc = useLoc();
  const phone = useMediaQuery(theme.breakpoints.down("sm"));
  const { showSuccess, showError } = useToast();
  const { confirm, ConfirmDialog } = useConfirmDialog();
  const { data, isLoading, error } = usePermissionMatrix();
  const refresh = useRefreshMatrix();

  const [view, setView] = useState<View>("roles");
  const [filters, setFilters] = useState<Filters>(noFilters);
  const [draft, dispatch] = useReducer(draftReducer, undefined, emptyDraft);
  const [saving, setSaving] = useState(false);
  const [undoPlan, setUndoPlan] = useState<SavePlan | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [phoneRole, setPhoneRole] = useState<number | null>(null);
  const [userId, setUserId] = useState<number | null>(null);
  const [menu, setMenu] = useState<{ role: MatrixRole; anchor: HTMLElement } | null>(null);
  const [editRole, setEditRole] = useState<MatrixRole | null>(null);
  const [newOpen, setNewOpen] = useState<null | { start?: StartFrom; name?: string }>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [pendingStart, setPendingStart] = useState<{ roleId: number; ids: number[] } | null>(null);

  const base = useMemo(() => (data ? buildBase(data) : null), [data]);
  const changes = useMemo(() => (base ? countChanges(base, draft) : { total: 0, roles: 0, people: 0 }), [base, draft]);

  const roles = useMemo(() => (data ? activeRoles(data.roles) : []), [data]);

  // a role that was just created takes its preset into the draft once the new matrix has arrived
  useEffect(() => {
    if (pendingStart && base?.roles.has(pendingStart.roleId)) {
      dispatch({ type: "setRole", base, roleId: pendingStart.roleId, ids: pendingStart.ids });
      setPendingStart(null);
    }
  }, [pendingStart, base]);

  // leaving with unsaved ticks asks first
  useEffect(() => {
    if (!changes.total) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [changes.total]);

  // the undo offer disappears after a while
  useEffect(() => {
    if (!undoPlan) return;
    const id = window.setTimeout(() => setUndoPlan(null), 30000);
    return () => window.clearTimeout(id);
  }, [undoPlan]);

  useEffect(() => {
    if (phone && roles.length && (phoneRole === null || !roles.some((r) => r.role_id === phoneRole))) setPhoneRole((roles.find((r) => !r.is_admin) ?? roles[0]).role_id);
  }, [phone, roles, phoneRole]);

  const columns = phone ? roles.filter((r) => r.role_id === phoneRole) : roles;

  const perms = useMemo(() => {
    if (!data || !base) return [] as MatrixPermission[];
    const cols = roles.filter((r) => !r.is_admin);
    const differs = (p: MatrixPermission) => {
      if (!filters.differs || view !== "roles" || cols.length < 2) return true;
      const v = cols.map((r) => roleSet(base, draft, r.role_id).has(p.permission_id));
      return v.some((x) => x !== v[0]);
    };
    return filterPermissions(data.permissions, filters, differs);
  }, [data, base, draft, roles, filters, view]);

  const save = useCallback(async () => {
    if (!base) return;
    setSaving(true);
    try {
      const plan = buildSavePlan(draft);
      const undo = buildUndoPlan(base, draft);
      await sendPlan(plan);
      dispatch({ type: "reset" });
      setUndoPlan(undo);
      showSuccess(t("permissionsPage.saved", { count: changes.total }));
    } catch (e) {
      showError(errText(e));
    } finally {
      await refresh();
      setSaving(false);
    }
  }, [base, draft, changes.total, refresh, showError, showSuccess, t]);

  const undo = useCallback(async () => {
    if (!undoPlan) return;
    setUndoing(true);
    try {
      await sendPlan(undoPlan);
      setUndoPlan(null);
      showSuccess(t("permissionsPage.undone"));
    } catch (e) {
      showError(errText(e));
    } finally {
      await refresh();
      setUndoing(false);
    }
  }, [undoPlan, refresh, showError, showSuccess, t]);

  const onCreate = async (v: { roleName: string; description: string; start: StartFrom }) => {
    if (!data) return;
    setCreating(true);
    setCreateError(null);
    try {
      const role = await createRole({ roleName: v.roleName, description: v.description || undefined, hierarchyLevel: 10 });
      if (v.start.kind === "role") await cloneRole(v.start.roleId, role.role_id);
      if (v.start.kind === "preset") {
        const key = v.start.key;
        const preset = data.presets.find((p) => p.key === key);
        if (preset) setPendingStart({ roleId: role.role_id, ids: presetIds(preset, data.permissions) });
      }
      await refresh();
      setNewOpen(null);
      setPhoneRole(role.role_id);
      showSuccess(t("permissionsPage.newRole.created", { name: role.role_name }));
    } catch (e) {
      setCreateError(errText(e));
    } finally {
      setCreating(false);
    }
  };

  const removeRole = async (role: MatrixRole) => {
    const ok = await confirm({
      title: t("permissionsPage.deleteRole.title", { name: role.role_name }),
      message: role.user_count > 0 ? t("permissionsPage.deleteRole.withUsers", { count: role.user_count }) : t("permissionsPage.deleteRole.noUsers"),
      confirmLabel: t("permissionsPage.deleteRole.confirm"),
      severity: "error",
    });
    if (!ok) return;
    try {
      await roleApi.deleteRole(role.role_id);
      showSuccess(t("permissionsPage.deleteRole.done", { name: role.role_name }));
      await refresh();
    } catch (e) {
      showError(errText(e));
    }
  };

  if (isLoading || !data || !base) {
    return (
      <Box sx={{ p: 4, display: "flex", justifyContent: "center" }}>
        {error ? <Alert severity="error">{errText(error)}</Alert> : <GearGridLoader />}
      </Box>
    );
  }

  const menuRole = menu?.role ?? null;
  const closeMenu = () => setMenu(null);
  const fill = (ids: number[]) => {
    if (menuRole) dispatch({ type: "setRole", base, roleId: menuRole.role_id, ids });
    closeMenu();
  };

  const selectedRole = roles.find((r) => r.role_id === phoneRole) ?? null;

  return (
    <Box sx={{ p: { xs: 1.5, md: 2.5 }, maxWidth: 1700, mx: "auto", display: "flex", flexDirection: "column", minHeight: 0 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap", mb: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 200 }}>
          <Typography component="h1" sx={{ fontSize: 20, fontWeight: 700 }}>{t("permissionsPage.title")}</Typography>
          <Typography sx={{ fontSize: 13, color: "text.secondary" }}>{t("permissionsPage.subtitle")}</Typography>
        </Box>
        <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v: View | null) => v && setView(v)} aria-label={t("permissionsPage.views.label")}>
          {(["roles", "people", "compare"] as const).map((v) => (
            <ToggleButton key={v} value={v} sx={{ textTransform: "none", px: 1.5, fontWeight: view === v ? 600 : 400 }}>
              {t(VIEW_LABEL[v])}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Button variant="outlined" size="small" startIcon={<AddIcon />} onClick={() => { setCreateError(null); setNewOpen({}); }}>
          {t("permissionsPage.newRole.button")}
        </Button>
      </Box>

      {/* search and filters */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", mb: 1.5 }}>
        {phone && view === "roles" && selectedRole && (
          <Box sx={{ display: "flex", gap: 0.5, width: "100%" }}>
            <Select size="small" fullWidth value={phoneRole ?? ""} onChange={(e) => setPhoneRole(Number(e.target.value))} inputProps={{ "aria-label": t("permissionsPage.pickRole") }}>
              {roles.map((r) => (
                <MenuItem key={r.role_id} value={r.role_id}>{r.role_name}</MenuItem>
              ))}
            </Select>
            <Button size="small" variant="outlined" aria-label={t("permissionsPage.roleMenu", { role: selectedRole.role_name })} onClick={(e) => setMenu({ role: selectedRole, anchor: e.currentTarget })} sx={{ minWidth: 40, px: 0 }}>
              <MoreVertIcon fontSize="small" />
            </Button>
          </Box>
        )}
        <TextField
          size="small"
          value={filters.query}
          onChange={(e) => setFilters({ ...filters, query: e.target.value })}
          placeholder={t("permissionsPage.search")}
          sx={{ flex: { xs: "1 1 100%", sm: "0 1 300px" } }}
          slotProps={{
            input: { startAdornment: (<InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>) },
            htmlInput: { "aria-label": t("permissionsPage.search") },
          }}
        />
        <FormControl size="small" sx={{ minWidth: 180, flex: { xs: "1 1 100%", sm: "0 0 auto" } }}>
          <Select displayEmpty value={filters.group} onChange={(e) => setFilters({ ...filters, group: String(e.target.value) })} inputProps={{ "aria-label": t("permissionsPage.groupFilter") }}>
            <MenuItem value="">{t("permissionsPage.allGroups")}</MenuItem>
            {data.groups.map((g) => (
              <MenuItem key={g.key} value={g.key}>{loc.group(g)}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControlLabel
          sx={{ m: 0 }}
          control={<Checkbox size="small" sx={{ p: "6px" }} checked={filters.risky} onChange={(e) => setFilters({ ...filters, risky: e.target.checked })} />}
          label={<Typography sx={{ fontSize: 14 }}>{t("permissionsPage.riskyOnly")}</Typography>}
        />
        {view === "roles" && !phone && (
          <FormControlLabel
            sx={{ m: 0 }}
            control={<Checkbox size="small" sx={{ p: "6px" }} checked={filters.differs} onChange={(e) => setFilters({ ...filters, differs: e.target.checked })} />}
            label={<Typography sx={{ fontSize: 14 }}>{t("permissionsPage.differsOnly")}</Typography>}
          />
        )}
        {view === "people" && (
          <FormControlLabel
            sx={{ m: 0 }}
            control={<Checkbox size="small" sx={{ p: "6px" }} checked={filters.overridden} onChange={(e) => setFilters({ ...filters, overridden: e.target.checked })} />}
            label={<Typography sx={{ fontSize: 14 }}>{t("permissionsPage.overriddenOnly")}</Typography>}
          />
        )}
        <Typography sx={{ fontSize: 13, color: "text.secondary", fontVariantNumeric: "tabular-nums", ml: { sm: "auto" } }} aria-live="polite">
          {t("permissionsPage.shown", { shown: perms.length, total: data.permissions.length })}
        </Typography>
      </Box>

      {view === "roles" &&
        (perms.length ? (
          <MatrixGrid
            base={base}
            draft={draft}
            dispatch={dispatch}
            columns={columns}
            perms={perms}
            groups={data.groups}
            phone={phone}
            forceOpen={Boolean(filters.query.trim() || filters.group)}
            onRoleMenu={(role, anchor) => setMenu({ role, anchor })}
          />
        ) : (
          <Typography sx={{ p: 2, fontSize: 14, color: "text.secondary" }}>{t("permissionsPage.noMatch")}</Typography>
        ))}
      {view === "people" && <PeopleView data={data} base={base} draft={draft} dispatch={dispatch} filters={filters} userId={userId} onUser={setUserId} phone={phone} />}
      {view === "compare" && <CompareView data={data} base={base} draft={draft} filters={filters} phone={phone} />}

      <SaveBar changes={changes} saving={saving} onSave={save} onDiscard={() => dispatch({ type: "reset" })} onUndo={undoPlan && !changes.total ? undo : null} undoing={undoing} />

      {/* role tools */}
      <Menu anchorEl={menu?.anchor ?? null} open={Boolean(menu)} onClose={closeMenu} slotProps={{ paper: { sx: { maxHeight: 420 } } }}>
        {menuRole && !menuRole.is_admin && (
          <MenuItem onClick={() => { setEditRole(menuRole); closeMenu(); }}>{t("permissionsPage.roleTools.edit")}</MenuItem>
        )}
        {menuRole && (
          <MenuItem onClick={() => { setCreateError(null); setNewOpen({ start: { kind: "role", roleId: menuRole.role_id }, name: t("permissionsPage.roleTools.copyName", { name: menuRole.role_name }) }); closeMenu(); }}>
            {t("permissionsPage.roleTools.duplicate")}
          </MenuItem>
        )}
        {menuRole && !menuRole.is_admin && <Divider />}
        {menuRole && !menuRole.is_admin && <ListSubheader sx={{ lineHeight: "28px" }}>{t("permissionsPage.presets")}</ListSubheader>}
        {menuRole && !menuRole.is_admin &&
          data.presets.map((p) => (
            <MenuItem key={p.key} onClick={() => fill(presetIds(p, data.permissions))}>{loc.pick(p.label_en, p.label_si)}</MenuItem>
          ))}
        {menuRole && !menuRole.is_admin && <Divider />}
        {menuRole && !menuRole.is_admin && <MenuItem onClick={() => fill(data.permissions.map((p) => p.permission_id))}>{t("permissionsPage.roleTools.all")}</MenuItem>}
        {menuRole && !menuRole.is_admin && <MenuItem onClick={() => fill([])}>{t("permissionsPage.roleTools.none")}</MenuItem>}
        {menuRole && !menuRole.is_admin && !menuRole.is_system_default && <Divider />}
        {menuRole && !menuRole.is_admin && !menuRole.is_system_default && (
          <MenuItem sx={{ color: "error.main" }} onClick={() => { const r = menuRole; closeMenu(); void removeRole(r); }}>{t("permissionsPage.roleTools.delete")}</MenuItem>
        )}
      </Menu>
      <RoleFormDrawer open={Boolean(editRole)} roleToEdit={editRole} onClose={() => setEditRole(null)} onSuccess={() => { setEditRole(null); void refresh(); }} />
      <NewRoleDialog
        open={Boolean(newOpen)}
        onClose={() => setNewOpen(null)}
        roles={roles}
        presets={data.presets}
        initialStart={newOpen?.start}
        initialName={newOpen?.name}
        busy={creating}
        error={createError}
        onCreate={onCreate}
      />
      <ConfirmDialog />
    </Box>
  );
}
