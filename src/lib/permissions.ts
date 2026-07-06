import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getStaffSession } from "./admin-auth";
import {
  COURT_PERMISSION_ROLES,
  isCourtPermissionRoleKey,
  resolveCourtPermissionRoles,
  type CourtPermissionRoleKey,
} from "./court-permission-roles";
import { fetchGuildMember } from "./discord-oauth";
import { SESSION_COOKIE, verifySessionToken } from "./staff-auth";
import {
  getStaffUserById,
  patchUserDiscordSync,
  type StaffUser,
} from "./staff-users";
import {
  ADMIN_ROLES,
  STAFF_ROLES,
  ROLE_HIERARCHY,
  deriveRoleFromIds,
  isStaffRole,
  roleRank,
  type StaffRole,
} from "./roles";
import { listAllGrants } from "./role-permissions-store";
import { PERMISSION_SCOPES, type PermissionScope } from "./permission-scopes";

// ===========================================================================
// Scope-based RBAC — mirrors community-forum's permissions.ts. Access is driven
// by the role_permissions table (edited live in /admin/permissions) layered
// over hardcoded defaults, with a webmaster absolute-bypass on top.
//
// Webmaster sits ABOVE founder, is set ONLY in the DB (users.is_webmaster),
// is never shown as a "role" (the site shows the staff role), and gets EVERY
// permission. Founder gets everything by default but stays toggleable.
// ===========================================================================

export type Permissions = {
  isStaff: boolean; // can review applications / staff portal
  isAdmin: boolean; // holds any management-tier scope
  isWebmaster: boolean; // DB-only absolute bypass
};

// Scopes that make someone "admin" for coarse gates / nav.
const ADMIN_SCOPES: PermissionScope[] = [
  "applications.manage",
  "rosters.manage",
  "users.manage",
  "errors.view",
  "permissions.manage",
  "analytics.view",
  "webhooks.manage",
  "settings.manage",
  "court.review",
  "court.manage",
];

// ---------------------------------------------------------------------------
// Grant cache (short TTL so portal edits propagate quickly)
// ---------------------------------------------------------------------------
type PermissionCache = { map: Map<string, boolean>; expiresAt: number };
let permissionCache: PermissionCache | null = null;
const CACHE_TTL_MS = 5_000;

function grantKey(role: string, permission: string): string {
  return `${role}:${permission}`;
}

async function loadGrants(): Promise<Map<string, boolean>> {
  const now = Date.now();
  if (permissionCache && permissionCache.expiresAt > now) {
    return permissionCache.map;
  }
  const map = new Map<string, boolean>();
  for (const grant of await listAllGrants()) {
    map.set(grantKey(grant.role, grant.permission), grant.granted);
  }
  permissionCache = { map, expiresAt: now + CACHE_TTL_MS };
  return map;
}

export function invalidatePermissionCache(): void {
  permissionCache = null;
}

export async function fetchDiscordRoleIdsForUser(
  discordId: string,
): Promise<string[]> {
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!botToken || !guildId) return [];

  try {
    const member = await fetchGuildMember(botToken, guildId, discordId);
    return member?.roles ?? [];
  } catch {
    return [];
  }
}

type VerifiedAuthorizationState = {
  role: StaffRole | null;
  discordRoleIds: string[];
};

async function verifyDiscordAuthorizationState(user: {
  discordId: string;
  role: StaffRole | null;
  serverJoinDate?: string | null;
}): Promise<VerifiedAuthorizationState> {
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!botToken || !guildId) {
    return { role: user.role, discordRoleIds: [] };
  }

  try {
    const member = await fetchGuildMember(botToken, guildId, user.discordId);
    const discordRoleIds = member?.roles ?? [];
    const role = deriveRoleFromIds(discordRoleIds);

    if (role !== user.role) {
      void patchUserDiscordSync(user.discordId, {
        role,
        serverJoinDate: member?.joined_at ?? user.serverJoinDate ?? null,
      }).catch((error) => {
        console.error("Failed to persist Discord role sync:", error);
      });
    }

    return { role, discordRoleIds };
  } catch (error) {
    console.error("Failed to verify Discord roles for authorization:", error);
    return { role: null, discordRoleIds: [] };
  }
}

// ---------------------------------------------------------------------------
// Core checks
// ---------------------------------------------------------------------------

export type PermissionMatrixRole = StaffRole | CourtPermissionRoleKey;

// Hardcoded defaults (safety net), by role rank — used when the DB has no row.
// Founder defaults to everything (but is overridable in the matrix).
export function getHardcodedDefault(
  role: PermissionMatrixRole | null,
  permission: string,
): boolean {
  if (!role) return false;

  if (isCourtPermissionRoleKey(role)) {
    const courtRole = COURT_PERMISSION_ROLES.find((entry) => entry.key === role);
    if (!courtRole?.scopes.includes(permission as PermissionScope)) {
      return false;
    }
    return true;
  }

  if (!isStaffRole(role)) return false;
  // Founder is owner-equivalent: everything by default (still toggleable).
  if (role === "FOUNDER") return true;

  // Admin/manager roles: the management surface (not permissions.manage).
  if (ADMIN_ROLES.includes(role)) {
    if (
      permission === "applications.review" ||
      permission === "applications.manage" ||
      permission === "rosters.manage" ||
      permission === "analytics.view" ||
      permission === "errors.view" ||
      permission === "users.manage" ||
      permission === "webhooks.manage" ||
      permission === "settings.manage" ||
      permission === "court.review" ||
      permission === "court.manage"
    ) {
      return true;
    }
  }

  // Staff roles: review applications.
  if (STAFF_ROLES.includes(role) && permission === "applications.review") {
    return true;
  }

  return false;
}

// Roles at or below `role` in seniority — the role itself plus all juniors.
// Senior roles inherit every permission their juniors hold.
function inheritedRoles(role: StaffRole): StaffRole[] {
  const rank = roleRank(role);
  return ROLE_HIERARCHY.filter((other) => roleRank(other) <= rank);
}

// A single role's OWN grant for a scope: explicit DB value if set, else the
// hardcoded default. (No inheritance at this level.)
function ownGrant(
  map: Map<string, boolean>,
  role: StaffRole,
  permission: string,
): boolean {
  const key = grantKey(role, permission);
  if (map.has(key)) return map.get(key)!;
  return getHardcodedDefault(role, permission);
}

function ownOverride(
  map: Map<string, boolean>,
  role: StaffRole,
  permission: string,
): boolean | null {
  const key = grantKey(role, permission);
  return map.has(key) ? map.get(key)! : null;
}

function courtRoleOwnGrant(
  map: Map<string, boolean>,
  role: CourtPermissionRoleKey,
  permission: string,
): boolean {
  const key = grantKey(role, permission);
  if (map.has(key)) return map.get(key)!;
  return getHardcodedDefault(role, permission);
}

async function getCourtPermissionScopes(
  discordRoleIds: string[],
): Promise<string[]> {
  const activeRoles = resolveCourtPermissionRoles(discordRoleIds);
  if (activeRoles.length === 0) return [];

  const map = await loadGrants();
  const scopes = new Set<string>();

  for (const courtRoleKey of activeRoles) {
    const courtRole = COURT_PERMISSION_ROLES.find(
      (entry) => entry.key === courtRoleKey,
    );
    if (!courtRole) continue;

    for (const scope of courtRole.scopes) {
      if (courtRoleOwnGrant(map, courtRoleKey, scope)) {
        scopes.add(scope);
      }
    }
  }

  return [...scopes];
}

// Resolution order: webmaster bypass -> this role's explicit DB override ->
// inherited grant (this role OR any junior role, via DB grant or hardcoded default).
export async function hasPermission(
  role: StaffRole | null,
  isWebmaster: boolean,
  permission: PermissionScope | string,
): Promise<boolean> {
  if (isWebmaster) return true;
  if (!role) return false;

  const map = await loadGrants();
  const override = ownOverride(map, role, permission);
  if (override !== null) return override;

  return inheritedRoles(role).some((r) => ownGrant(map, r, permission));
}

export async function hasVerifiedPermission(
  user: Pick<
    StaffUser,
    "discordId" | "role" | "isWebmaster" | "serverJoinDate"
  >,
  permission: PermissionScope | string,
): Promise<boolean> {
  if (user.isWebmaster) return true;
  const verified = await verifyDiscordAuthorizationState(user);
  return hasPermission(verified.role, false, permission);
}

// Every scope -> granted, for a role (used by the matrix / me route).
export async function getPermissionsForRole(
  role: StaffRole | null,
  isWebmaster: boolean,
): Promise<Record<string, boolean>> {
  const result: Record<string, boolean> = {};

  if (isWebmaster) {
    for (const scope of PERMISSION_SCOPES) result[scope] = true;
    return result;
  }

  const map = await loadGrants();
  const roles = role ? inheritedRoles(role) : [];
  for (const scope of PERMISSION_SCOPES) {
    const override = role ? ownOverride(map, role, scope) : null;
    result[scope] = override ?? roles.some((r) => ownGrant(map, r, scope));
  }
  return result;
}

// The granted scope list for a role (the resolved set).
export async function getGrantedScopeList(
  role: StaffRole | null,
  isWebmaster: boolean,
  discordRoleIds: string[] = [],
): Promise<string[]> {
  if (isWebmaster) return [...PERMISSION_SCOPES];

  const resolved = await getPermissionsForRole(role, false);
  const staffScopes = Object.entries(resolved)
    .filter(([, granted]) => granted)
    .map(([scope]) => scope);

  const courtScopes = await getCourtPermissionScopes(discordRoleIds);
  return [...new Set([...staffScopes, ...courtScopes])];
}

// Coarse boolean flags derived from the resolved scope set.
export function deriveFlags(scopes: string[], isWebmaster: boolean): Permissions {
  return {
    isStaff: scopes.includes("applications.review"),
    isAdmin: scopes.some((scope) => (ADMIN_SCOPES as string[]).includes(scope)),
    isWebmaster,
  };
}

// ---------------------------------------------------------------------------
// Viewer context
// ---------------------------------------------------------------------------

export type ViewerContext = {
  userId: number;
  discordId: string;
  role: StaffRole | null;
  scopes: string[];
} & Permissions;

async function buildContext(user: {
  id: number;
  discordId: string;
  role: StaffRole | null;
  isWebmaster: boolean;
  serverJoinDate?: string | null;
}): Promise<ViewerContext> {
  const verified = user.isWebmaster
    ? { role: user.role, discordRoleIds: [] }
    : await verifyDiscordAuthorizationState(user);
  const scopes = await getGrantedScopeList(
    verified.role,
    user.isWebmaster,
    verified.discordRoleIds,
  );
  return {
    userId: user.id,
    discordId: user.discordId,
    role: verified.role,
    scopes,
    ...deriveFlags(scopes, user.isWebmaster),
  };
}

// For route handlers (have a Request). Returns null if not signed in.
export async function getViewerContextFromRequest(
  request: Request,
): Promise<ViewerContext | null> {
  const session = await getStaffSession(request);
  if (!session) return null;

  const user = await getStaffUserById(session.userId);
  if (!user) return null;

  return buildContext(user);
}

// For server components (read the session cookie directly). Null if anonymous.
export async function getViewerContextFromCookies(): Promise<ViewerContext | null> {
  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload) return null;

    const user = await getStaffUserById(payload.userId);
    if (!user || user.discordId !== payload.discordId) return null;

    return buildContext(user);
  } catch {
    return null;
  }
}

// Gate for a specific scope in route handlers. Returns { error } or { ctx }.
export async function requirePermission(
  request: Request,
  scope: PermissionScope,
) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return {
      error: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }
  if (!ctx.scopes.includes(scope)) {
    return {
      error: NextResponse.json({ error: "Forbidden." }, { status: 403 }),
    };
  }
  return { ctx };
}
