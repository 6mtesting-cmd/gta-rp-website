import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/permissions";
import { applyReviewAction, getType } from "@/lib/application-store";
import { createNotification } from "@/lib/notifications-store";
import { getStaffUserById } from "@/lib/staff-users";
import { fireWebhookEvent } from "@/lib/discord-webhook";
import { reflectApplicationDecision } from "@/lib/application-discord";
import type { ApplicationReviewAction } from "@/lib/application-types";

type RouteContext = { params: Promise<{ id: string }> };

const REVIEW_ACTIONS: ApplicationReviewAction[] = ["accepted", "denied"];

const NOTES_MAX = 4000;

function parseId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

// POST: a reviewer (Moderator+) advances the submission's workflow. On a final
// accepted/denied decision, the applicant is notified.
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

  const payload = (body ?? {}) as { action?: unknown; notes?: unknown };

  if (
    typeof payload.action !== "string" ||
    !REVIEW_ACTIONS.includes(payload.action as ApplicationReviewAction)
  ) {
    return NextResponse.json({ error: "Invalid review action." }, { status: 400 });
  }
  const action = payload.action as ApplicationReviewAction;

  let notes: string | null = null;
  if (payload.notes !== undefined && payload.notes !== null) {
    if (typeof payload.notes !== "string") {
      return NextResponse.json({ error: "Notes must be text." }, { status: 400 });
    }
    const trimmed = payload.notes.trim();
    if (trimmed.length > NOTES_MAX) {
      return NextResponse.json(
        { error: `Notes must be ${NOTES_MAX} characters or fewer.` },
        { status: 400 },
      );
    }
    notes = trimmed || null;
  }

  try {
    const result = await applyReviewAction(id, auth.ctx.userId, action, notes);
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
      return NextResponse.json(
        { error: "Invalid review action." },
        { status: 400 },
      );
    }

    // Notify the applicant on a final decision. createNotification swallows its
    // own errors, so a notification failure never breaks the review.
    if (action === "accepted" || action === "denied") {
      await createNotification({
        userId: result.submission.userId,
        type: "application",
        message: `Your application was ${action}.`,
        link: "/applications/status",
      });

      const [applicant, type, reviewer] = await Promise.all([
        getStaffUserById(result.submission.userId).catch(() => null),
        getType(result.submission.applicationType).catch(() => null),
        getStaffUserById(auth.ctx.userId).catch(() => null),
      ]);

      // Fire-and-forget: notify subscribed Discord webhooks. Never throws.
      void fireWebhookEvent(
        action === "accepted" ? "application.accepted" : "application.denied",
        {
          title:
            action === "accepted"
              ? "Application accepted"
              : "Application denied",
          color: action === "accepted" ? 0x22c55e : 0xef4444,
          fields: [
            {
              name: "Applicant",
              value: applicant?.name ?? "Unknown",
              inline: true,
            },
            {
              name: "Type",
              value: type?.name ?? result.submission.applicationType,
              inline: true,
            },
          ],
          footer: `Application ${action}`,
        },
      );

      // Re-render the interactive bot message in place (purple -> green/red).
      void reflectApplicationDecision(
        result.submission,
        type,
        {
          name: applicant?.name ?? "Unknown",
          discordId: applicant?.discordId ?? "",
        },
        action,
        reviewer?.name ?? null,
      );
    }

    return NextResponse.json({ success: true, submission: result.submission });
  } catch (error) {
    console.error("Failed to apply review action:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
