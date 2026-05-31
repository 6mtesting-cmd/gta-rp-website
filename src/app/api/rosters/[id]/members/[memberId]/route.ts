import { NextResponse } from "next/server";

import { getViewerContextFromRequest } from "@/lib/permissions";
import {
  getRosterById,
  getRosterMemberById,
  removeRosterMember,
  updateRosterMember,
} from "@/lib/rosters-store";
import { fireWebhookEvent } from "@/lib/discord-webhook";
import {
  ROSTER_STATUSES,
  type RosterMemberEdit,
  type RosterMemberStatus,
} from "@/lib/roster-types";

type RouteContext = { params: Promise<{ id: string; memberId: string }> };

const SHORT_MAX = 60;
const NOTES_MAX = 1000;

function parseId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

// Shared auth + resolution for PATCH/DELETE. Returns either an error response
// to short-circuit, or the validated ids.
async function authorize(request: Request, context: RouteContext) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return {
      error: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }
  if (!ctx.isStaff) {
    return {
      error: NextResponse.json({ error: "Forbidden." }, { status: 403 }),
    };
  }

  const { id: rawId, memberId: rawMemberId } = await context.params;
  const rosterId = parseId(rawId);
  const memberId = parseId(rawMemberId);
  if (rosterId === null || memberId === null) {
    return {
      error: NextResponse.json(
        { error: "Invalid identifier." },
        { status: 400 },
      ),
    };
  }

  const member = await getRosterMemberById(memberId);
  if (!member || member.rosterId !== rosterId) {
    return {
      error: NextResponse.json({ error: "Member not found." }, { status: 404 }),
    };
  }

  return { memberId, member };
}

type ValidationResult =
  | { ok: true; edit: RosterMemberEdit }
  | { ok: false; error: string };

// Coerces a trimmed string field (rank/callsign/badgeNumber): empty -> null,
// over the cap -> error.
function validateShort(
  value: unknown,
): { ok: true; value: string | null } | { ok: false } {
  if (value === null) return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false };
  const trimmed = value.trim();
  if (trimmed.length > SHORT_MAX) return { ok: false };
  return { ok: true, value: trimmed || null };
}

function validateEdit(body: unknown): ValidationResult {
  const payload = (body ?? {}) as Record<string, unknown>;
  const edit: RosterMemberEdit = {};

  for (const key of ["rank", "callsign", "badgeNumber"] as const) {
    if (key in payload) {
      const result = validateShort(payload[key]);
      if (!result.ok) {
        return {
          ok: false,
          error: `${key} must be ${SHORT_MAX} characters or fewer.`,
        };
      }
      edit[key] = result.value;
    }
  }

  if ("status" in payload) {
    const status = payload.status;
    if (
      typeof status !== "string" ||
      !(ROSTER_STATUSES as string[]).includes(status)
    ) {
      return { ok: false, error: "Invalid status." };
    }
    edit.status = status as RosterMemberStatus;
  }

  if ("notes" in payload) {
    const notes = payload.notes;
    if (notes === null) {
      edit.notes = null;
    } else if (typeof notes === "string") {
      const trimmed = notes.trim();
      if (trimmed.length > NOTES_MAX) {
        return {
          ok: false,
          error: `Notes must be ${NOTES_MAX} characters or fewer.`,
        };
      }
      edit.notes = trimmed || null;
    } else {
      return { ok: false, error: "Notes must be text." };
    }
  }

  if ("hidden" in payload) {
    if (typeof payload.hidden !== "boolean") {
      return { ok: false, error: "Hidden must be a boolean." };
    }
    edit.hidden = payload.hidden;
  }

  if ("sortOrder" in payload) {
    if (
      typeof payload.sortOrder !== "number" ||
      !Number.isInteger(payload.sortOrder)
    ) {
      return { ok: false, error: "Sort order must be an integer." };
    }
    edit.sortOrder = payload.sortOrder;
  }

  return { ok: true, edit };
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await authorize(request, context);
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const result = validateEdit(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    await updateRosterMember(auth.memberId, result.edit);
  } catch (error) {
    console.error("Failed to update roster member:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await authorize(request, context);
  if ("error" in auth) return auth.error;

  try {
    await removeRosterMember(auth.memberId);
  } catch (error) {
    console.error("Failed to remove roster member:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }

  // Fire-and-forget: notify subscribed Discord webhooks. Never throws.
  const roster = await getRosterById(auth.member.rosterId).catch(() => null);
  void fireWebhookEvent("roster.member_removed", {
    title: "Roster member removed",
    fields: [
      {
        name: "Roster",
        value: roster?.name ?? `#${auth.member.rosterId}`,
        inline: true,
      },
      { name: "Member", value: `<@${auth.member.discordId}>`, inline: true },
    ],
    footer: "Roster updated",
  });

  return NextResponse.json({ success: true });
}
