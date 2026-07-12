import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

import { applyReviewAction, getType } from "@/lib/application-store";
import { hasVerifiedPermission } from "@/lib/permissions";
import { createNotification } from "@/lib/notifications-store";
import {
  getStaffUserByDiscordId,
  getStaffUserById,
} from "@/lib/staff-users";
import { reflectApplicationDecision } from "@/lib/application-discord";

// Endpoint the Discord bot calls when a reviewer clicks Accept/Deny on an
// application message. Authenticated by a shared secret (DISCORD_BOT_API_SECRET)
// in the `x-bot-secret` header; the clicking reviewer is identified by their
// Discord ID and must hold the applications.review permission. On success the
// decision is recorded and the Discord message is recolored in place.

function secretOk(provided: string | null): boolean {
  const expected = process.env.DISCORD_BOT_API_SECRET?.trim();
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!secretOk(request.headers.get("x-bot-secret"))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: {
    submissionId?: unknown;
    action?: unknown;
    reviewerDiscordId?: unknown;
    notes?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const submissionId = Number(body.submissionId);
  if (!Number.isInteger(submissionId) || submissionId <= 0) {
    return NextResponse.json({ error: "Invalid submissionId." }, { status: 400 });
  }
  let action: "accepted" | "denied";
  if (body.action === "accepted") action = "accepted";
  else if (body.action === "denied") action = "denied";
  else {
    return NextResponse.json(
      { error: "action must be 'accepted' or 'denied'." },
      { status: 400 },
    );
  }
  if (
    typeof body.reviewerDiscordId !== "string" ||
    !body.reviewerDiscordId.trim()
  ) {
    return NextResponse.json(
      { error: "reviewerDiscordId is required." },
      { status: 400 },
    );
  }
  const reviewerDiscordId = body.reviewerDiscordId.trim();
  const notes =
    typeof body.notes === "string" ? body.notes.trim().slice(0, 4000) || null : null;

  try {
    // Identify + authorize the reviewer by their Discord ID.
    const reviewer = await getStaffUserByDiscordId(reviewerDiscordId);
    if (!reviewer) {
      return NextResponse.json(
        { error: "No account found for that Discord user." },
        { status: 403 },
      );
    }
    const allowed = await hasVerifiedPermission(reviewer, "applications.review");
    if (!allowed) {
      return NextResponse.json(
        { error: "You don't have permission to review applications." },
        { status: 403 },
      );
    }

    const result = await applyReviewAction(
      submissionId,
      reviewer.id,
      action,
      notes,
    );
    if (!result.ok) {
      if (result.reason === "not_found") {
        return NextResponse.json(
          { error: "Submission not found." },
          { status: 404 },
        );
      }
      if (result.reason === "already_decided") {
        return NextResponse.json(
          { error: "This application has already been decided." },
          { status: 409 },
        );
      }
      if (result.reason === "self_review") {
        return NextResponse.json(
          { error: "You can't review your own application." },
          { status: 403 },
        );
      }
      return NextResponse.json({ error: "Invalid action." }, { status: 400 });
    }

    const [applicant, type] = await Promise.all([
      getStaffUserById(result.submission.userId).catch(() => null),
      getType(result.submission.applicationType).catch(() => null),
    ]);

    // Notify the applicant (swallows its own errors).
    await createNotification({
      userId: result.submission.userId,
      type: "application",
      message: `Your application was ${action}.`,
      link: "/applications/status",
    });

    // Re-render the message in place (the bot already handled the click).
    void reflectApplicationDecision(
      result.submission,
      type,
      {
        name: applicant?.name ?? "Unknown",
        discordId: applicant?.discordId ?? "",
      },
      action,
      reviewer.name,
    );

    return NextResponse.json({
      ok: true,
      status: result.submission.status,
      reviewer: reviewer.name,
    });
  } catch (error) {
    console.error("Bot application decision failed:", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 },
    );
  }
}
