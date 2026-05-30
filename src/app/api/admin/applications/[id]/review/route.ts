import { NextResponse } from "next/server";
import { requireStaffSession } from "@/lib/admin-auth";
import { reviewApplication } from "@/lib/review-application";
import { formatReviewerLabel, getStaffUserById } from "@/lib/staff-users";
import type { ReviewAction } from "@/lib/discord-application";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireStaffSession(request);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const applicationId = Number(id);
  if (!Number.isInteger(applicationId) || applicationId < 1) {
    return NextResponse.json({ error: "Invalid application ID." }, { status: 400 });
  }

  let body: { action?: ReviewAction };
  try {
    body = (await request.json()) as { action?: ReviewAction };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!body.action || !["accept", "deny", "review"].includes(body.action)) {
    return NextResponse.json({ error: "Invalid review action." }, { status: 400 });
  }

  const user = await getStaffUserById(auth.session.userId);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const result = await reviewApplication(
    applicationId,
    body.action,
    formatReviewerLabel(user),
  );

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({
    success: true,
    status: result.status,
    roleAssigned: result.roleAssigned,
    roleError: result.roleError,
  });
}
