import { cookies } from "next/headers";

import { getStaffSession } from "./admin-auth";
import { SESSION_COOKIE, verifySessionToken } from "./staff-auth";
import { getStaffUserById } from "./staff-users";
import { roleRank, STAFF_MIN_RANK, ADMIN_MIN_RANK, type StaffRole } from "./roles";

export type Permissions = {
  isStaff: boolean; // edit roster members, /staff portal, review applications
  isAdmin: boolean; // create/manage rosters, /admin
  isWebmaster: boolean; // delete rosters (DB-only flag)
};

// Permissions come from the user's stored role (synced at login) plus the
// DB-only webmaster flag. Webmasters keep their displayed staff role but gain
// delete powers regardless of rank.
export function computePermissions(
  role: StaffRole | null,
  isWebmaster: boolean,
): Permissions {
  const rank = roleRank(role);
  return {
    isStaff: rank >= STAFF_MIN_RANK,
    isAdmin: rank >= ADMIN_MIN_RANK,
    isWebmaster: Boolean(isWebmaster),
  };
}

export type ViewerContext = {
  userId: number;
  discordId: string;
  role: StaffRole | null;
} & Permissions;

function toContext(user: {
  id: number;
  discordId: string;
  role: StaffRole | null;
  isWebmaster: boolean;
}): ViewerContext {
  return {
    userId: user.id,
    discordId: user.discordId,
    role: user.role,
    ...computePermissions(user.role, user.isWebmaster),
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

  return toContext(user);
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

    return toContext(user);
  } catch {
    return null;
  }
}
