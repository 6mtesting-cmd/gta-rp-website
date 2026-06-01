import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";
import { listNotifications } from "@/lib/notifications-store";

export async function GET(request: Request) {
  let session;
  try {
    session = await getStaffSession(request);
  } catch {
    return NextResponse.json(
      { error: "Sign-in is not configured. Set SESSION_SECRET." },
      { status: 503 },
    );
  }
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const notifications = await listNotifications(session.userId);
  return NextResponse.json({ notifications });
}
