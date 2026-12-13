import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { roleApi } from "@/features/admin/api/admin.api";
import type { MatrixData } from "./types";
import type { SavePlan } from "./model";

export const MATRIX_KEY = ["permission-matrix"] as const;

export const fetchMatrix = async (): Promise<MatrixData> => {
  const res = (await api.get("/permission-management/matrix")) as any;
  return (res.data ?? res) as MatrixData;
};

export const usePermissionMatrix = () => useQuery({ queryKey: MATRIX_KEY, queryFn: fetchMatrix, staleTime: 0 });

/** Send a plan: one request per role, one per person. Stops at the first failure. */
export const sendPlan = async (plan: SavePlan) => {
  for (const r of plan.roles) await roleApi.assignPermissions(r.roleId, r.permissionIds);
  for (const u of plan.users) await api.put(`/permission-management/user-overrides/${u.userId}`, { changes: u.changes });
};

export const useRefreshMatrix = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: MATRIX_KEY });
};

export const cloneRole = (sourceRoleId: number, targetRoleId: number) =>
  api.post("/permission-management/clone-role", { sourceRoleId, targetRoleId });

export const createRole = async (data: { roleName: string; description?: string; hierarchyLevel?: number }) => {
  const res = (await roleApi.createRole(data)) as any;
  return (res.data?.role ?? res.role) as { role_id: number; role_name: string };
};
