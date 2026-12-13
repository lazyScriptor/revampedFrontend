// Shapes of the GET /api/permission-management/matrix reply (after api.ts unwraps response.data).
export interface MatrixPermission {
  permission_id: number;
  permission_code: string;
  module_name: string;
  description?: string | null;
  group: string;
  label_en: string;
  label_si: string;
  description_en: string;
  description_si: string;
  risk: boolean;
  /** false: nothing checks this code yet */
  enforced: boolean;
  order: number;
}

export interface MatrixGroup {
  key: string;
  label_en: string;
  label_si: string;
}

export interface MatrixRole {
  role_id: number;
  role_name: string;
  description?: string | null;
  hierarchy_level: number;
  is_active: boolean;
  is_system_default?: boolean;
  is_admin: boolean;
  user_count: number;
  Permissions: { permission_id: number; permission_code: string }[];
}

export interface MatrixUser {
  user_id: number;
  username: string;
  first_name?: string | null;
  last_name?: string | null;
  is_active: boolean;
  Roles: { role_id: number; role_name: string; hierarchy_level: number }[];
}

export type OverrideKind = "grant" | "revoke";

export interface MatrixOverride {
  user_id: number;
  permission_id: number;
  grant_type: OverrideKind;
}

export interface MatrixPreset {
  key: string;
  label_en: string;
  label_si: string;
  codes: string[];
}

export interface MatrixData {
  permissions: MatrixPermission[];
  groups: MatrixGroup[];
  presets: MatrixPreset[];
  roles: MatrixRole[];
  users: MatrixUser[];
  overrides: MatrixOverride[];
}
