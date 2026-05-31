// Role definitions + helpers, modeled on the community-forum app's roles.ts
// (genericized for this project's roles — no LEO/GSRP roles). Access control is
// scope-based RBAC (see permissions.ts); roles only provide identity, display,
// and an ordering for "X or higher" checks. `role` is the single highest tier a
// user holds in Discord, synced at login. Webmaster is NOT a role here — it's a
// DB-only flag (users.is_webmaster) that bypasses all permission checks and is
// never shown (the site displays the staff role).

// Role hierarchy from highest to lowest.
export const ROLE_HIERARCHY = [
  "founder",
  "co_founder",
  "community_director",
  "management",
  "admin",
  "moderator",
  "member",
] as const;

export type StaffRole = (typeof ROLE_HIERARCHY)[number];

// Group roles by permission level (used for default permission grants).
export const ADMIN_ROLES: StaffRole[] = [
  "founder",
  "co_founder",
  "community_director",
  "management",
  "admin",
];
export const STAFF_ROLES: StaffRole[] = ["moderator"];
export const BASIC_ROLES: StaffRole[] = ["member"];

export function isStaffRole(value: string | null): value is StaffRole {
  return value !== null && (ROLE_HIERARCHY as readonly string[]).includes(value);
}

// Discord role ID per app role — overridable via DISCORD_ROLE_<KEY>_ID env vars,
// with the current server's IDs as defaults. Config, not secret; read
// defensively so this module is safe to import from client components too.
const DEFAULT_ROLE_IDS: Record<StaffRole, string> = {
  founder: "1399255537044029470",
  co_founder: "1468060196394762453",
  community_director: "1510239155270062101",
  management: "1399255611182551221",
  admin: "1399255940326363146",
  moderator: "1399492046091452487",
  member: "1399765779733286942",
};

function envRoleId(role: StaffRole): string {
  const key = `DISCORD_ROLE_${role.toUpperCase()}_ID`;
  const value = typeof process !== "undefined" ? process.env?.[key] : undefined;
  return value?.trim() || DEFAULT_ROLE_IDS[role];
}

// Discord role ID map per app role (community-forum's getDiscordRoles).
export function getDiscordRoles(): Record<StaffRole, string> {
  return Object.fromEntries(
    ROLE_HIERARCHY.map((role) => [role, envRoleId(role)]),
  ) as Record<StaffRole, string>;
}

// Map a set of Discord role IDs to the highest app role held, or null
// (community-forum's mapDiscordRoleToAppRole).
export function mapDiscordRoleToAppRole(
  discordRoleIds: string[],
): StaffRole | null {
  const ids = getDiscordRoles();
  for (const role of ROLE_HIERARCHY) {
    if (discordRoleIds.includes(ids[role])) return role;
  }
  return null;
}

// Alias kept for existing callers.
export const deriveRoleFromIds = mapDiscordRoleToAppRole;

// Seniority as a comparable number (higher = more senior), from hierarchy
// position. Used for "X or higher" checks (e.g. an application's requiredRole).
export function roleRank(role: string | null): number {
  if (!isStaffRole(role)) return 0;
  return ROLE_HIERARCHY.length - (ROLE_HIERARCHY as readonly string[]).indexOf(role);
}

// Title-case a role key for display (community-forum's formatRoleDisplay):
// "co_founder" -> "Co Founder".
export function formatRoleDisplay(role: string | null): string {
  if (!role) return "";
  return role
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

// Display label for a known role (null for unknown values).
export function roleLabel(role: string | null): string | null {
  return isStaffRole(role) ? formatRoleDisplay(role) : null;
}

// Permission-group helpers (community-forum's hasAdminPermission /
// hasStaffPermission). Coarse role-based checks; granular access is scope-based.
export function hasAdminPermission(role: string | null): boolean {
  return isStaffRole(role) && ADMIN_ROLES.includes(role);
}

export function hasStaffPermission(role: string | null): boolean {
  return (
    isStaffRole(role) &&
    (ADMIN_ROLES.includes(role) || STAFF_ROLES.includes(role))
  );
}
