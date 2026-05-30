import { NextResponse } from "next/server";
import { getStaffUserById } from "./staff-users";
import {
  getSessionTokenFromRequest,
  verifySessionToken,
} from "./staff-auth";

export type StaffSession = {
  userId: number;
  email: string;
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
  if (!user || user.email !== payload.email) return null;

  return {
    userId: user.id,
    email: user.email,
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
