import { NextResponse } from "next/server";

import { getStaffSession, isReviewer } from "@/lib/admin-auth";
import { clearSessionCookie } from "@/lib/staff-auth";
import { getStaffUserById, touchLastActive } from "@/lib/staff-users";
import { resolvePermissions } from "@/lib/permissions";

export async function GET(request: Request) {
  try {
    const session = await getStaffSession(request);
    if (!session) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    const user = await getStaffUserById(session.userId);

    // Passive activity ping (throttled to once/min) drives the online dot.
    try {
      await touchLastActive(session.userId);
    } catch (error) {
      console.error("Failed to update last_active:", error);
    }

    return NextResponse.json({
      user: {
        ...session,
        image: user?.image ?? null,
      },
      isReviewer: await isReviewer(session.discordId),
      permissions: await resolvePermissions(
        session.discordId,
        user?.discordRoles ?? [],
      ),
    });
  } catch {
    return NextResponse.json(
      { error: "Staff login is not configured." },
      { status: 503 },
    );
  }
}

export async function DELETE() {
  return NextResponse.json(
    { success: true },
    { headers: { "Set-Cookie": clearSessionCookie() } },
  );
}
