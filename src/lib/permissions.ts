import { cookies } from "next/headers";

import { getStaffSession } from "./admin-auth";
import { SESSION_COOKIE, verifySessionToken } from "./staff-auth";
import { getStaffUserById } from "./staff-users";
import { REVIEWER_ROLE_IDS } from "./discord-application";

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

export type ViewerContext = {
  userId: number;
  discordId: string;
  roleIds: string[];
} & Permissions;

function toContext(
  userId: number,
  discordId: string,
  roleIds: string[],
): ViewerContext {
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

  return toContext(user.id, user.discordId, user.discordRoles);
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

    return toContext(user.id, user.discordId, user.discordRoles);
  } catch {
    return null;
  }
}
