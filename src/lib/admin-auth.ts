import { NextResponse } from "next/server";
import { getStaffUserById } from "./staff-users";
import {
  getSessionTokenFromRequest,
  verifySessionToken,
} from "./staff-auth";

export type StaffSession = {
  userId: number;
  discordId: string;
  discordUsername: string;
  displayName: string;
};

export async function getStaffSession(
  request: Request,
): Promise<StaffSession | null> {
  const token = getSessionTokenFromRequest(request);
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await getStaffUserById(payload.userId);
  if (!user || user.discordId !== payload.discordId) return null;

  return {
    userId: user.id,
    discordId: user.discordId,
    discordUsername: user.discordUsername,
    displayName: user.displayName,
  };
}

export async function requireStaffSession(request: Request) {
  try {
    const session = await getStaffSession(request);
    if (!session) {
      return {
        error: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
      };
    }
    return { session };
  } catch {
    return {
      error: NextResponse.json(
        { error: "Staff login is not configured. Set SESSION_SECRET." },
        { status: 503 },
      ),
    };
  }
}
