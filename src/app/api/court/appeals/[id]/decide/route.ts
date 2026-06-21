import { NextResponse } from "next/server";

import { courtDevApiGuard } from "@/lib/court-dev-guard";
import { decideAppeal } from "@/lib/court-store";
import { requirePermission } from "@/lib/permissions";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = courtDevApiGuard();
  if (guard) return guard;

  const gate = await requirePermission(request, "court.review");
  if (gate.error) return gate.error;

  const appealId = Number((await params).id);
  if (!Number.isInteger(appealId) || appealId <= 0) {
    return NextResponse.json({ error: "Invalid appeal ID." }, { status: 400 });
  }

  let body: { decision?: unknown; notes?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (body.decision !== "granted" && body.decision !== "denied") {
    return NextResponse.json(
      { error: "Decision must be 'granted' or 'denied'." },
      { status: 400 },
    );
  }

  try {
    const appeal = await decideAppeal(
      appealId,
      body.decision,
      gate.ctx.userId,
      typeof body.notes === "string" ? body.notes : null,
    );
    return NextResponse.json({ appeal });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to decide appeal.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
