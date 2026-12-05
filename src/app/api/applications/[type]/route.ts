import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";
import { getViewerContextFromRequest } from "@/lib/permissions";
import { roleRank } from "@/lib/roles";
import {
  getType,
  createSubmission,
  validateResponses,
} from "@/lib/application-store";
import { getStaffUserById } from "@/lib/staff-users";
import { fireWebhookEvent } from "@/lib/discord-webhook";
import { announceApplicationSubmitted } from "@/lib/application-discord";
import { enforceRateLimit } from "@/lib/rate-limit";

type RouteContext = { params: Promise<{ type: string }> };

// Public: fetch a single open application type by slug (the form to fill in).
export async function GET(_request: Request, context: RouteContext) {
  const { type: slug } = await context.params;

  try {
    const type = await getType(slug);
    // 404 for both missing and closed types so a closed form isn't probeable.
    if (!type || !type.isOpen) {
      return NextResponse.json(
        { error: "Application not found." },
        { status: 404 },
      );
    }
    return NextResponse.json({ type });
  } catch (error) {
    console.error("Failed to load application type:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

// Submit an application. Requires sign-in; enforces the type's requiredRole;
// validates responses; blocks duplicates / active cooldowns.
export async function POST(request: Request, context: RouteContext) {
  const { type: slug } = await context.params;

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

  // Submitting applications is cheap to spam (fires webhooks + a Discord bot
  // message per attempt), so throttle per user independent of the duplicate/
  // cooldown checks below.
  const limited = enforceRateLimit(
    `apply:${session.userId}`,
    5,
    10 * 60 * 1000,
  );
  if (limited) return limited;

  let type;
  try {
    type = await getType(slug);
  } catch (error) {
    console.error("Failed to load application type:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
  if (!type || !type.isOpen) {
    return NextResponse.json(
      { error: "Application not found." },
      { status: 404 },
    );
  }

  // Enforce a minimum role to apply, when the type requires one.
  if (type.requiredRole) {
    const ctx = await getViewerContextFromRequest(request);
    if (!ctx || roleRank(ctx.role) < roleRank(type.requiredRole)) {
      return NextResponse.json(
        { error: "You do not have the required role to apply." },
        { status: 403 },
      );
    }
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

  const rawResponses = (body as { responses?: unknown })?.responses;
  if (rawResponses === null || typeof rawResponses !== "object") {
    return NextResponse.json(
      { error: "Responses are required." },
      { status: 400 },
    );
  }

  // Coerce to the Record<string,string> contract: stringify primitive values,
  // ignore everything else.
  const responses: Record<string, string> = {};
  for (const [key, value] of Object.entries(rawResponses as Record<string, unknown>)) {
    if (typeof value === "string") responses[key] = value;
    else if (typeof value === "number" || typeof value === "boolean") {
      responses[key] = String(value);
    }
  }

  const validationError = validateResponses(type, responses);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  try {
    const result = await createSubmission(session.userId, slug, responses);
    if (!result.ok) {
      if (result.reason === "duplicate") {
        return NextResponse.json(
          { error: "You already have an open application of this type." },
          { status: 409 },
        );
      }
      // cooldown
      return NextResponse.json(
        {
          error: "You are in a cooldown period and cannot re-apply yet.",
          cooldownUntil: result.cooldownUntil,
        },
        { status: 409 },
      );
    }

    const applicant = await getStaffUserById(session.userId).catch(() => null);

    // Fire-and-forget: notify subscribed Discord webhooks. Never throws.
    void fireWebhookEvent("application.submitted", {
      title: "New application submitted",
      fields: [
        { name: "Applicant", value: applicant?.name ?? "Unknown", inline: true },
        { name: "Type", value: type.name, inline: true },
      ],
      footer: "Application submitted",
    });

    // Post the interactive (Approve/Deny) bot message to the type's channel and
    // record its coordinates on the submission. Never throws.
    void announceApplicationSubmitted(result.submission, type, {
      name: applicant?.name ?? "Unknown",
      discordId: session.discordId,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to submit application:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
