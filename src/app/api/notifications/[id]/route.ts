import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";
import { markRead } from "@/lib/notifications-store";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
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

  const { id } = await context.params;
  const notificationId = Number(id);
  if (!Number.isInteger(notificationId) || notificationId < 1) {
    return NextResponse.json(
      { error: "Invalid notification ID." },
      { status: 400 },
    );
  }

  await markRead(session.userId, notificationId);
  return NextResponse.json({ success: true });
}
