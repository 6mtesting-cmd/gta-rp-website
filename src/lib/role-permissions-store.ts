import { getSupabase } from "./supabase";

// Dynamic role -> permission grants, stored in the role_permissions table.
// These layer on top of the static role tiers in roles.ts. Each (role,
// permission) pair is unique; `granted` toggles the grant on/off.

export type PermissionGrant = {
  role: string;
  permission: string;
  granted: boolean;
};

type GrantRow = {
  role: string;
  permission: string;
  granted: boolean;
};

// Every stored grant, across all roles.
export async function listAllGrants(): Promise<PermissionGrant[]> {
  const { data, error } = await getSupabase()
    .from("role_permissions")
    .select("role, permission, granted");

  if (error) throw error;

  return ((data ?? []) as GrantRow[]).map((row) => ({
    role: row.role,
    permission: row.permission,
    granted: row.granted,
  }));
}

// Upsert a single grant. The UNIQUE(role, permission) constraint lets us upsert
// on that pair so toggling is idempotent.
export async function setPermission(
  role: string,
  permission: string,
  granted: boolean,
): Promise<void> {
  const { error } = await getSupabase()
    .from("role_permissions")
    .upsert(
      {
        role,
        permission,
        granted,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "role,permission" },
    );

  if (error) throw error;
}

// Permissions currently granted (granted = true) for a role.
export async function getGrantedScopes(role: string): Promise<string[]> {
  const { data, error } = await getSupabase()
    .from("role_permissions")
    .select("permission")
    .eq("role", role)
    .eq("granted", true);

  if (error) throw error;

  return ((data ?? []) as { permission: string }[]).map(
    (row) => row.permission,
  );
}

// Whether a role currently holds a specific permission. A null role (anonymous)
// never has any dynamic permission.
export async function hasPermission(
  role: string | null,
  permission: string,
): Promise<boolean> {
  if (!role) return false;

  const { data, error } = await getSupabase()
    .from("role_permissions")
    .select("granted")
    .eq("role", role)
    .eq("permission", permission)
    .maybeSingle();

  if (error) throw error;

  return Boolean(data?.granted);
}
