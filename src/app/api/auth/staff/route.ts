import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";
import { clearSessionCookie } from "@/lib/staff-auth";
import { getStaffUserById, touchLastActive } from "@/lib/staff-users";
import { getGrantedScopeList, deriveFlags } from "@/lib/permissions";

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

    const scopes = await getGrantedScopeList(
      user?.role ?? null,
      user?.isWebmaster ?? false,
    );
    const permissions = deriveFlags(scopes, user?.isWebmaster ?? false);

    return NextResponse.json({
      user: {
        ...session,
        image: user?.image ?? null,
        role: user?.role ?? null,
      },
      isReviewer: permissions.isStaff,
      permissions,
      scopes,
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
