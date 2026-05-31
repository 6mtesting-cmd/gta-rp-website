import { NextResponse } from "next/server";

import { getViewerContextFromRequest } from "@/lib/permissions";
import { createRoster } from "@/lib/rosters-store";

const NAME_MAX = 80;
const DESCRIPTION_MAX = 500;

export async function POST(request: Request) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!ctx.isAdmin) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const payload = (body ?? {}) as { name?: unknown; description?: unknown };

  if (typeof payload.name !== "string") {
    return NextResponse.json({ error: "Name is required." }, { status: 400 });
  }
  const name = payload.name.trim();
  if (!name) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 });
  }
  if (name.length > NAME_MAX) {
    return NextResponse.json(
      { error: `Name must be ${NAME_MAX} characters or fewer.` },
      { status: 400 },
    );
  }

  let description: string | null = null;
  if (payload.description !== undefined && payload.description !== null) {
    if (typeof payload.description !== "string") {
      return NextResponse.json(
        { error: "Description must be text." },
        { status: 400 },
      );
    }
    const trimmed = payload.description.trim();
    if (trimmed.length > DESCRIPTION_MAX) {
      return NextResponse.json(
        { error: `Description must be ${DESCRIPTION_MAX} characters or fewer.` },
        { status: 400 },
      );
    }
    description = trimmed || null;
  }

  try {
    const roster = await createRoster({ name, description }, ctx.userId);
    return NextResponse.json({ roster }, { status: 201 });
  } catch (error) {
    console.error("Failed to create roster:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
