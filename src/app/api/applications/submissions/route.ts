import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";
import { requirePermission } from "@/lib/permissions";
import {
  listMySubmissions,
  listSubmissionsForReview,
  type ReviewFilters,
} from "@/lib/application-store";
import { APPLICATION_STATUSES } from "@/lib/application-types";
import type { ApplicationStatus } from "@/lib/application-types";

// GET: two modes.
//  ?mine=1 -> the signed-in user's own submissions (any signed-in user).
//  otherwise -> the reviewer queue (requireReviewer), with optional
//               ?status= and ?type= filters.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const mine = url.searchParams.get("mine");

  if (mine === "1" || mine === "true") {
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

    try {
      const submissions = await listMySubmissions(session.userId);
      return NextResponse.json({ submissions });
    } catch (error) {
      console.error("Failed to list submissions:", error);
      return NextResponse.json(
        { error: "Something went wrong. Please try again." },
        { status: 500 },
      );
    }
  }

  // Reviewer queue.
  const auth = await requirePermission(request, "applications.review");
  if ("error" in auth) return auth.error;

  const filters: ReviewFilters = {};

  const status = url.searchParams.get("status");
  if (status) {
    if (!(APPLICATION_STATUSES as string[]).includes(status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    filters.status = status as ApplicationStatus;
  }

  const type = url.searchParams.get("type");
  if (type) filters.type = type;

  try {
    const submissions = await listSubmissionsForReview(filters);
    return NextResponse.json({ submissions });
  } catch (error) {
    console.error("Failed to list submissions for review:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
