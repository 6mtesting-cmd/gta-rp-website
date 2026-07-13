import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/permissions";
import { addNote, getSubmission } from "@/lib/application-store";

type RouteContext = { params: Promise<{ id: string }> };

const CONTENT_MAX = 4000;

function parseId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

// POST: a reviewer (Moderator+) adds an internal note to a submission.
export async function POST(request: Request, context: RouteContext) {
  const auth = await requirePermission(request, "applications.review");
  if ("error" in auth) return auth.error;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Invalid identifier." }, { status: 400 });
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

  const content = (body as { content?: unknown })?.content;
  if (typeof content !== "string" || !content.trim()) {
    return NextResponse.json({ error: "Note content is required." }, { status: 400 });
  }
  const trimmed = content.trim();
  if (trimmed.length > CONTENT_MAX) {
    return NextResponse.json(
      { error: `Note must be ${CONTENT_MAX} characters or fewer.` },
      { status: 400 },
    );
  }

  try {
    const submission = await getSubmission(id);
    if (!submission) {
      return NextResponse.json(
        { error: "Submission not found." },
        { status: 404 },
      );
    }
    if (submission.userId === auth.ctx.userId) {
      return NextResponse.json(
        { error: "You can't add internal notes to your own application." },
        { status: 403 },
      );
    }

    const note = await addNote(id, auth.ctx.userId, trimmed);
    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    console.error("Failed to add note:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
