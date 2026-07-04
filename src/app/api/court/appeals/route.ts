import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";
import { courtDevApiGuard } from "@/lib/court-dev-guard";
import { fileAppeal, listAppealQueue } from "@/lib/court-store";
import { validateAppealReason } from "@/lib/court-validation";
import { requirePermission } from "@/lib/permissions";
import { getStaffUserById } from "@/lib/staff-users";

export async function GET(request: Request) {
  const guard = courtDevApiGuard();
  if (guard) return guard;

  const gate = await requirePermission(request, "court.review");
  if (gate.error) return gate.error;

  try {
    const appeals = await listAppealQueue();
    return NextResponse.json({ appeals });
  } catch (error) {
    console.error("GET /api/court/appeals failed:", error);
    return NextResponse.json(
      { error: "Failed to load appeals." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const guard = courtDevApiGuard();
  if (guard) return guard;

  const session = await getStaffSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = validateAppealReason(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const user = await getStaffUserById(session.userId);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const appeal = await fileAppeal(
      parsed.caseId,
      session.userId,
      user.discordId,
      parsed.reason,
    );
    return NextResponse.json({ appeal });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to file appeal.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
