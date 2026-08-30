// Role definitions + helpers, modeled on the community-forum app's roles.ts
// (genericized for this project — no LEO/subdivision roles, no Prisma). Access
// control is scope-based RBAC (see permissions.ts); roles provide identity,
// display, an ordering for "X or higher" checks, and Discord-ID mapping.
//
// `role` is the single highest tier a user holds in Discord, synced at login.
// Webmaster is NOT a role here — it's a DB-only flag (users.is_webmaster) that
// bypasses all permission checks and is never shown (the site shows the role).

// Role hierarchy from highest to lowest.
export const ROLE_HIERARCHY = [
  "FOUNDER",
  "CO_FOUNDER",
  "LEAD_DEVELOPER",
  "DEVELOPMENT_MANAGER",
  "COMMUNITY_DIRECTOR",
  "SR_MANAGEMENT",
  "MANAGEMENT",
  "SR_ADMIN",
  "ADMIN",
  "MODERATOR",
  "MEMBER",
] as const;

export type StaffRole = (typeof ROLE_HIERARCHY)[number];

// Group roles by permission level (feeds the default permission grants).
export const ADMIN_ROLES: StaffRole[] = [
  "FOUNDER",
  "CO_FOUNDER",
  "LEAD_DEVELOPER",
  "DEVELOPMENT_MANAGER",
  "COMMUNITY_DIRECTOR",
  "SR_MANAGEMENT",
  "MANAGEMENT",
  "SR_ADMIN",
  "ADMIN",
];
export const STAFF_ROLES: StaffRole[] = ["MODERATOR"];
export const BASIC_ROLES: StaffRole[] = ["MEMBER"];

export function isStaffRole(value: string | null): value is StaffRole {
  return value !== null && (ROLE_HIERARCHY as readonly string[]).includes(value);
}

// Coarse role-based checks (community-forum's hasAdminPermission /
// hasStaffPermission). Granular access is scope-based (see permissions.ts).
export function hasAdminPermission(role?: string | null): boolean {
  return !!role && ADMIN_ROLES.includes(role as StaffRole);
}

export function hasStaffPermission(role?: string | null): boolean {
  return (
    !!role &&
    (ADMIN_ROLES.includes(role as StaffRole) ||
      STAFF_ROLES.includes(role as StaffRole))
  );
}

// Seniority as a comparable number (higher = more senior), from hierarchy
// position. Used for "X or higher" checks (e.g. an application's requiredRole).
export function roleRank(role: string | null): number {
  if (!isStaffRole(role)) return 0;
  return (
    ROLE_HIERARCHY.length - (ROLE_HIERARCHY as readonly string[]).indexOf(role)
  );
}

// Custom display labels where the Discord title differs from the auto-formatted key.
const ROLE_DISPLAY_LABELS: Partial<Record<StaffRole, string>> = {
  LEAD_DEVELOPER: "Director of Development",
  SR_MANAGEMENT: "Sr. Management",
  SR_ADMIN: "Senior Admin",
  MEMBER: "Citizen",
};

// Format a role key for display: "CO_FOUNDER" -> "Co Founder".
export function formatRoleDisplay(role: string | null): string {
  if (!role) return "";
  if (isStaffRole(role) && ROLE_DISPLAY_LABELS[role]) {
    return ROLE_DISPLAY_LABELS[role]!;
  }
  return role
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

// Display label for a known role (null for unknown values).
export function roleLabel(role: string | null): string | null {
  return isStaffRole(role) ? formatRoleDisplay(role) : null;
}

// True when `role` is at least as senior as `minimum` in ROLE_HIERARCHY.
export function hasRoleAtLeast(
  role: string | null,
  minimum: StaffRole,
): boolean {
  return roleRank(role) >= roleRank(minimum);
}

// Discord role ID per app role — overridable via DISCORD_ROLE_<KEY>_ID env vars,
// with the current server's IDs as defaults. Config, not secret; read
// defensively so this module is safe to import from client components too.
const DEFAULT_ROLE_IDS: Record<StaffRole, string> = {
  FOUNDER: "1399255537044029470",
  CO_FOUNDER: "1468060196394762453",
  LEAD_DEVELOPER: "1399256231453130824",
  DEVELOPMENT_MANAGER: "1520248150827471020",
  COMMUNITY_DIRECTOR: "1510239155270062101",
  SR_MANAGEMENT: "1523485134014120099",
  MANAGEMENT: "1399255611182551221",
  SR_ADMIN: "1543522503366807562",
  ADMIN: "1399255940326363146",
  MODERATOR: "1399492046091452487",
  MEMBER: "1399765779733286942",
};

function envRoleId(role: StaffRole): string {
  const key = `DISCORD_ROLE_${role}_ID`; // role keys are already UPPER_SNAKE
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

// Discord role IDs for anyone who should appear in the members directory.
export function getCommunityDiscordRoleIds(): string[] {
  return Object.values(getDiscordRoles());
}

// Tailwind pill classes per role, used for role group headers / badges. Literal
// class strings so the Tailwind JIT includes them.
export const ROLE_PILL_CLASSES: Record<StaffRole, string> = {
  FOUNDER: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  CO_FOUNDER: "border-violet-500/40 bg-violet-500/10 text-violet-300",
  LEAD_DEVELOPER: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  DEVELOPMENT_MANAGER: "border-indigo-500/40 bg-indigo-500/10 text-indigo-300",
  COMMUNITY_DIRECTOR: "border-fuchsia-500/40 bg-fuchsia-500/10 text-fuchsia-300",
  SR_MANAGEMENT: "border-teal-500/40 bg-teal-500/10 text-teal-300",
  MANAGEMENT: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
  SR_ADMIN: "border-orange-500/40 bg-orange-500/10 text-orange-300",
  ADMIN: "border-rose-500/40 bg-rose-500/10 text-rose-300",
  MODERATOR: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  MEMBER: "border-zinc-500/40 bg-zinc-500/10 text-zinc-300",
};

// Pill classes for any role string (unknown roles fall back to the MEMBER style).
export function rolePillClasses(role: string | null): string {
  return isStaffRole(role) ? ROLE_PILL_CLASSES[role] : ROLE_PILL_CLASSES.MEMBER;
}
