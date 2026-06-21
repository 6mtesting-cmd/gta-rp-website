import { NextResponse } from "next/server";

import { courtDevApiGuard } from "@/lib/court-dev-guard";
import { sealCase } from "@/lib/court-store";
import { requirePermission } from "@/lib/permissions";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = courtDevApiGuard();
  if (guard) return guard;

  const gate = await requirePermission(request, "court.review");
  if (gate.error) return gate.error;

  const caseId = Number((await params).id);
  if (!Number.isInteger(caseId) || caseId <= 0) {
    return NextResponse.json({ error: "Invalid case ID." }, { status: 400 });
  }

  let body: { action?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (body.action !== "seal") {
    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  }

  try {
    const courtCase = await sealCase(caseId);
    return NextResponse.json({ case: courtCase });
  } catch (error) {
    console.error("PATCH /api/court/cases/[id] failed:", error);
    return NextResponse.json({ error: "Failed to seal case." }, { status: 500 });
  }
}
