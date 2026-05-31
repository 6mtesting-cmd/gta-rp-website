import { NextResponse } from "next/server";

import { getViewerContextFromRequest } from "@/lib/permissions";
import { resolveError } from "@/lib/error-store";

type RouteContext = { params: Promise<{ id: string }> };

function parseId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

export async function PATCH(request: Request, context: RouteContext) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!ctx.isAdmin) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Invalid error id." }, { status: 400 });
  }

  try {
    await resolveError(id, ctx.userId);
  } catch (error) {
    console.error("PATCH /api/errors/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to resolve error." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}
