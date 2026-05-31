import { NextResponse } from "next/server";
import { getStaffUserById } from "./staff-users";
import {
  getSessionTokenFromRequest,
  verifySessionToken,
} from "./staff-auth";
import { roleRank, STAFF_MIN_RANK } from "./roles";

export type StaffSession = {
  userId: number;
  discordId: string;
  name: string;
};

// Returns the session for ANY signed-in Discord user (every sign-in creates an
// account). Use requireReviewer to gate privileged staff actions.
export async function getStaffSession(
  request: Request,
): Promise<StaffSession | null> {
  const token = getSessionTokenFromRequest(request);
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await getStaffUserById(payload.userId);
  if (!user || user.discordId !== payload.discordId) return null;

  return { userId: user.id, discordId: user.discordId, name: user.name };
}

// Gate for staff-only endpoints (application review, etc.): must be signed in
// AND hold a staff role (Moderator or higher), based on the role synced at login.
export async function requireReviewer(request: Request) {
  let session: StaffSession | null;
  try {
    session = await getStaffSession(request);
  } catch {
    return {
      error: NextResponse.json(
        { error: "Staff login is not configured. Set SESSION_SECRET." },
        { status: 503 },
      ),
    };
  }

  if (!session) {
    return {
      error: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }

  const user = await getStaffUserById(session.userId);
  if (!user || roleRank(user.role) < STAFF_MIN_RANK) {
    return {
      error: NextResponse.json(
        { error: "Your Discord account does not have staff access." },
        { status: 403 },
      ),
    };
  }

  return { session };
}
