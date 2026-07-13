import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";
import { getViewerContextFromRequest } from "@/lib/permissions";
import {
  getSubmission,
  getType,
  listNotes,
  listHistory,
} from "@/lib/application-store";

type RouteContext = { params: Promise<{ id: string }> };

function parseId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

// GET: a reviewer (Moderator+) sees any submission plus its notes and review
// history. The owner sees only their own submission (no notes/history).
export async function GET(request: Request, context: RouteContext) {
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

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Invalid identifier." }, { status: 400 });
  }

  try {
    const submission = await getSubmission(id);
    if (!submission) {
      return NextResponse.json(
        { error: "Submission not found." },
        { status: 404 },
      );
    }

    const ctx = await getViewerContextFromRequest(request);
    const isReviewer = Boolean(ctx?.isStaff);
    const isOwner = submission.userId === session.userId;

    if (!isReviewer && !isOwner) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    // The type carries the question labels the detail view renders.
    const type = await getType(submission.applicationType);

    // Notes + history are reviewer-only and must stay hidden from the applicant.
    if (isReviewer && !isOwner) {
      const [notes, history] = await Promise.all([
        listNotes(id),
        listHistory(id),
      ]);
      return NextResponse.json({ submission, type, notes, history });
    }

    return NextResponse.json({ submission, type });
  } catch (error) {
    console.error("Failed to load submission:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
