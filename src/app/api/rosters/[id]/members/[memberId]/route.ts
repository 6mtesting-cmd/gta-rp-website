import { NextResponse } from "next/server";

import {
  authorizeRosterMemberAction,
  filterMemberEditForAccess,
  parseRosterId,
} from "@/lib/roster-api-auth";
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

function parseMemberId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

type ValidationResult =
  | { ok: true; edit: RosterMemberEdit }
  | { ok: false; error: string };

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
  const { id: rawId, memberId: rawMemberId } = await context.params;
  const rosterId = parseRosterId(rawId);
  const memberId = parseMemberId(rawMemberId);
  if (rosterId === null || memberId === null) {
    return NextResponse.json(
      { error: "Invalid identifier." },
      { status: 400 },
    );
  }

  const auth = await authorizeRosterMemberAction(request, rosterId, "write");
  if ("error" in auth) return auth.error;

  const member = await getRosterMemberById(memberId);
  if (!member || member.rosterId !== rosterId) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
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

  const result = validateEdit(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const edit = filterMemberEditForAccess(
    result.edit,
    auth.roster.slug,
    auth.access,
  );

  if (Object.keys(edit).length === 0) {
    return NextResponse.json(
      { error: "No allowed fields to update." },
      { status: 400 },
    );
  }

  try {
    await updateRosterMember(memberId, edit);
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
  const { id: rawId, memberId: rawMemberId } = await context.params;
  const rosterId = parseRosterId(rawId);
  const memberId = parseMemberId(rawMemberId);
  if (rosterId === null || memberId === null) {
    return NextResponse.json(
      { error: "Invalid identifier." },
      { status: 400 },
    );
  }

  const auth = await authorizeRosterMemberAction(request, rosterId, "write");
  if ("error" in auth) return auth.error;
  if (!auth.access.canAddRemove) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const member = await getRosterMemberById(memberId);
  if (!member || member.rosterId !== rosterId) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
  }

  try {
    await removeRosterMember(memberId);
  } catch (error) {
    console.error("Failed to remove roster member:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }

  const roster = await getRosterById(member.rosterId).catch(() => null);
  void fireWebhookEvent("roster.member_removed", {
    title: "Roster member removed",
    fields: [
      {
        name: "Roster",
        value: roster?.name ?? `#${member.rosterId}`,
        inline: true,
      },
      { name: "Member", value: `<@${member.discordId}>`, inline: true },
    ],
    footer: "Roster updated",
  });

  return NextResponse.json({ success: true });
}
