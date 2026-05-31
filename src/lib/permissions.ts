import { cookies } from "next/headers";

import { getStaffSession } from "./admin-auth";
import { SESSION_COOKIE, verifySessionToken } from "./staff-auth";
import { getStaffUserById } from "./staff-users";
import { REVIEWER_ROLE_IDS } from "./discord-application";
import { fetchGuildMember } from "./discord-oauth";

// Known Discord role IDs (mirrors the defaults in discord-staff.ts).
const FOUNDER = "1399255537044029470";
const CO_FOUNDER = "1468060196394762453";
const COMMUNITY_DIRECTOR = "1510239155270062101";
const MANAGEMENT = "1399255611182551221";
const LEAD_DEVELOPER = "1399256231453130824";

function parseIds(value: string | undefined, fallback: string[]): string[] {
  const raw = value?.trim();
  if (!raw) return fallback;
  return raw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

// Permission tiers, role-ID based and overridable via env. Defaults per the
// agreed mapping; change the env vars to re-map without touching code.
const ADMIN_ROLE_IDS = parseIds(process.env.ADMIN_ROLE_IDS, [
  FOUNDER,
  CO_FOUNDER,
  COMMUNITY_DIRECTOR,
  MANAGEMENT,
]);

const WEBMASTER_ROLE_IDS = parseIds(process.env.WEBMASTER_ROLE_IDS, [
  FOUNDER,
  LEAD_DEVELOPER,
]);

const STAFF_ROLE_IDS = parseIds(process.env.STAFF_ROLE_IDS, REVIEWER_ROLE_IDS);

function hasAny(roleIds: string[], allowed: string[]): boolean {
  return roleIds.some((id) => allowed.includes(id));
}

export type Permissions = {
  isAdmin: boolean;
  isWebmaster: boolean;
  isStaff: boolean;
};

export function computePermissions(roleIds: string[]): Permissions {
  return {
    isAdmin: hasAny(roleIds, ADMIN_ROLE_IDS),
    isWebmaster: hasAny(roleIds, WEBMASTER_ROLE_IDS),
    isStaff: hasAny(roleIds, STAFF_ROLE_IDS),
  };
}

// Resolve a user's roles LIVE from Discord (cached briefly), so permissions
// reflect their current server roles rather than the snapshot taken at login.
// Falls back to the stored roles when Discord can't be reached or the bot
// isn't configured.
const liveRolesCache = new Map<string, { roleIds: string[]; expiresAt: number }>();
const LIVE_ROLES_TTL_MS = 60_000;

async function liveRoleIds(discordId: string): Promise<string[] | null> {
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!botToken || !guildId) return null;

  const cached = liveRolesCache.get(discordId);
  if (cached && cached.expiresAt > Date.now()) return cached.roleIds;

  try {
    const member = await fetchGuildMember(botToken, guildId, discordId);
    if (!member) return null; // not in the guild — fall back to stored roles
    liveRolesCache.set(discordId, {
      roleIds: member.roles,
      expiresAt: Date.now() + LIVE_ROLES_TTL_MS,
    });
    return member.roles;
  } catch {
    return null;
  }
}

async function resolveRoleIds(
  discordId: string,
  storedRoles: string[],
): Promise<string[]> {
  const live = await liveRoleIds(discordId);
  return live ?? storedRoles;
}

export async function resolvePermissions(
  discordId: string,
  storedRoles: string[],
): Promise<Permissions> {
  return computePermissions(await resolveRoleIds(discordId, storedRoles));
}

export type ViewerContext = {
  userId: number;
  discordId: string;
  roleIds: string[];
} & Permissions;

async function buildContext(
  userId: number,
  discordId: string,
  storedRoles: string[],
): Promise<ViewerContext> {
  const roleIds = await resolveRoleIds(discordId, storedRoles);
  return { userId, discordId, roleIds, ...computePermissions(roleIds) };
}

// For route handlers (have a Request). Returns null if not signed in.
export async function getViewerContextFromRequest(
  request: Request,
): Promise<ViewerContext | null> {
  const session = await getStaffSession(request);
  if (!session) return null;

  const user = await getStaffUserById(session.userId);
  if (!user) return null;

  return buildContext(user.id, user.discordId, user.discordRoles);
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

    return buildContext(user.id, user.discordId, user.discordRoles);
  } catch {
    return null;
  }
}
