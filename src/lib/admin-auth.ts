import { getStaffUserById } from "./staff-users";
import {
  getSessionTokenFromRequest,
  verifySessionToken,
} from "./staff-auth";

export type StaffSession = {
  userId: number;
  discordId: string;
  name: string;
};

// Returns the session for ANY signed-in Discord user (every sign-in creates an
// account). Privileged actions are gated by scope via requirePermission /
// getViewerContextFromRequest in lib/permissions.ts.
export async function getStaffSession(
  request: Request,
): Promise<StaffSession | null> {
  const token = getSessionTokenFromRequest(request);
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await getStaffUserById(payload.userId);
  if (!user || user.discordId !== payload.discordId || user.isBanned) {
    return null;
  }

  return { userId: user.id, discordId: user.discordId, name: user.name };
}
