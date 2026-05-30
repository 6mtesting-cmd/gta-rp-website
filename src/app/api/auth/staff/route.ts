import { NextResponse } from "next/server";

import { getStaffSession, isReviewer } from "@/lib/admin-auth";
import { clearSessionCookie } from "@/lib/staff-auth";

export async function GET(request: Request) {
  try {
    const session = await getStaffSession(request);
    if (!session) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    return NextResponse.json({
      user: session,
      isReviewer: await isReviewer(session.discordId),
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
