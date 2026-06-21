import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

import { courtDevApiGuard } from "@/lib/court-dev-guard";
import { createCourtCase } from "@/lib/court-store";
import { validateCreateCaseInput } from "@/lib/court-validation";

function secretOk(provided: string | null): boolean {
  const expected = process.env.DISCORD_BOT_API_SECRET?.trim();
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

// Future CAD/MDT hook. In development accepts bot-authenticated arrests;
// in production returns 501 until CAD integration is enabled.
export async function POST(request: Request) {
  const guard = courtDevApiGuard();
  if (guard) return guard;

  if (!secretOk(request.headers.get("x-bot-secret"))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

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
    const courtCase = await createCourtCase(parsed.value, null);
    return NextResponse.json({ case: courtCase });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to record arrest.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
