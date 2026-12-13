import { useMemo, useState } from "react";
import { Autocomplete, Box, TextField, Typography } from "@mui/material";
import CheckOutlinedIcon from "@mui/icons-material/CheckOutlined";
import RemoveOutlinedIcon from "@mui/icons-material/RemoveOutlined";
import { useTranslation } from "react-i18next";
import type { MatrixData } from "../types";
import { activeRoles, effectiveForUser, filterPermissions, groupBlocks, overrideOf, personName, roleSet, type Base, type Draft, type Filters } from "../model";
import { PermissionLabel, useLoc } from "./PermissionLabel";

interface Option {
  key: string;
  kind: "role" | "user";
  id: number;
  label: string;
}

interface Props {
  data: MatrixData;
  base: Base;
  draft: Draft;
  filters: Filters;
  phone: boolean;
}

/** Two roles, two people, or a role and a person side by side: only the permissions that differ. */
export default function CompareView({ data, base, draft, filters, phone }: Props) {
  const { t } = useTranslation();
  const loc = useLoc();
  const options = useMemo<Option[]>(
    () => [
      ...activeRoles(data.roles).map((r) => ({ key: `r${r.role_id}`, kind: "role" as const, id: r.role_id, label: r.role_name })),
      ...data.users.map((u) => ({ key: `u${u.user_id}`, kind: "user" as const, id: u.user_id, label: personName(u) })),
    ],
    [data.roles, data.users],
  );
  const [a, setA] = useState<Option | null>(null);
  const [b, setB] = useState<Option | null>(null);

  const resultOf = (o: Option | null): ((permId: number) => boolean) | null => {
    if (!o) return null;
    if (o.kind === "role") {
      const role = data.roles.find((r) => r.role_id === o.id);
      const set = roleSet(base, draft, o.id);
      return (id) => Boolean(role?.is_admin) || set.has(id);
    }
    const user = data.users.find((u) => u.user_id === o.id)!;
    const eff = effectiveForUser(user, data.permissions, (rid) => roleSet(base, draft, rid), (pid) => overrideOf(base, draft, o.id, pid));
    return (id) => eff.get(id)?.on ?? false;
  };
  const ra = resultOf(a);
  const rb = resultOf(b);

  const diff = useMemo(
    () => (ra && rb ? filterPermissions(data.permissions, filters).filter((p) => ra(p.permission_id) !== rb(p.permission_id)) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [a, b, data.permissions, filters, base, draft],
  );
  const blocks = groupBlocks(diff, data.groups.map((g) => g.key));

  const picker = (value: Option | null, set: (o: Option | null) => void, label: string) => (
    <Autocomplete
      size="small"
      options={options}
      value={value}
      onChange={(_, v) => set(v)}
      groupBy={(o) => (o.kind === "role" ? t("permissionsPage.compare.roles") : t("permissionsPage.compare.people"))}
      getOptionLabel={(o) => o.label}
      isOptionEqualToValue={(x, y) => x.key === y.key}
      renderInput={(params) => <TextField {...params} label={label} />}
      sx={{ flex: 1, minWidth: 0 }}
    />
  );

  const mark = (on: boolean) =>
    on ? <CheckOutlinedIcon sx={{ fontSize: 18, color: "success.main" }} aria-label={t("permissionsPage.people.allowed")} /> : <RemoveOutlinedIcon sx={{ fontSize: 18, color: "text.disabled" }} aria-label={t("permissionsPage.people.notAllowed")} />;

  return (
    <Box>
      <Box sx={{ display: "flex", gap: 1, flexDirection: { xs: "column", sm: "row" }, mb: 1.5 }}>
        {picker(a, setA, t("permissionsPage.compare.first"))}
        {picker(b, setB, t("permissionsPage.compare.second"))}
      </Box>
      {(!a || !b) && <Typography sx={{ p: 2, fontSize: 14, color: "text.secondary" }}>{t("permissionsPage.compare.hint")}</Typography>}
      {a && b && (
        <>
          <Typography sx={{ fontSize: 13, color: "text.secondary", mb: 1, fontVariantNumeric: "tabular-nums" }} aria-live="polite">
            {diff.length ? t("permissionsPage.compare.count", { count: diff.length }) : t("permissionsPage.compare.same")}
          </Typography>
          {diff.length > 0 && (
            <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper", overflow: "hidden" }}>
              <Box sx={{ display: "grid", gridTemplateColumns: phone ? "minmax(0,1fr) 72px 72px" : "minmax(0,1fr) 150px 150px", px: 1.5, py: 0.75, borderBottom: 1, borderColor: "divider" }}>
                <Typography sx={{ fontSize: 12, fontWeight: 600, color: "text.secondary" }}>{t("permissionsPage.permission")}</Typography>
                <Typography sx={{ fontSize: 12, fontWeight: 600, textAlign: "center", overflowWrap: "anywhere" }}>{a.label}</Typography>
                <Typography sx={{ fontSize: 12, fontWeight: 600, textAlign: "center", overflowWrap: "anywhere" }}>{b.label}</Typography>
              </Box>
              {blocks.map((blk) => (
                <Box key={blk.key}>
                  <Box sx={{ px: 1.5, py: 0.75, bgcolor: "action.hover", borderBottom: 1, borderColor: "divider" }}>
                    <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{loc.group(data.groups.find((g) => g.key === blk.key)!)}</Typography>
                  </Box>
                  {blk.perms.map((p) => (
                    <Box key={p.permission_id} sx={{ display: "grid", gridTemplateColumns: phone ? "minmax(0,1fr) 72px 72px" : "minmax(0,1fr) 150px 150px", alignItems: "center", px: 1.5, minHeight: 36, borderBottom: 1, borderColor: "divider" }}>
                      <PermissionLabel p={p} />
                      <Box sx={{ display: "flex", justifyContent: "center" }}>{mark(ra!(p.permission_id))}</Box>
                      <Box sx={{ display: "flex", justifyContent: "center" }}>{mark(rb!(p.permission_id))}</Box>
                    </Box>
                  ))}
                </Box>
              ))}
            </Box>
          )}
        </>
      )}
    </Box>
  );
}
