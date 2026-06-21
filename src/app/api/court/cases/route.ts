import { NextResponse } from "next/server";

import { courtDevApiGuard } from "@/lib/court-dev-guard";
import { createCourtCase } from "@/lib/court-store";
import { validateCreateCaseInput } from "@/lib/court-validation";
import { requirePermission } from "@/lib/permissions";

export async function POST(request: Request) {
  const guard = courtDevApiGuard();
  if (guard) return guard;

  const gate = await requirePermission(request, "court.manage");
  if (gate.error) return gate.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = validateCreateCaseInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const courtCase = await createCourtCase(parsed.value, gate.ctx.userId);
    return NextResponse.json({ case: courtCase });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create case.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
