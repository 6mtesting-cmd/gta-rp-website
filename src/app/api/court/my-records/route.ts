import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";
import { courtDevApiGuard } from "@/lib/court-dev-guard";
import { listCasesForUser } from "@/lib/court-store";
import { getStaffUserById } from "@/lib/staff-users";

export async function GET(request: Request) {
  const guard = courtDevApiGuard();
  if (guard) return guard;

  const session = await getStaffSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const user = await getStaffUserById(session.userId);
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const records = await listCasesForUser(user.discordId);
    return NextResponse.json({ records });
  } catch (error) {
    console.error("GET /api/court/my-records failed:", error);
    return NextResponse.json(
      { error: "Failed to load your records." },
      { status: 500 },
    );
  }
}
