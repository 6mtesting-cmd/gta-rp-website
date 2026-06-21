import { NextResponse } from "next/server";

import { getViewerContextFromRequest } from "@/lib/permissions";
import {
  getRosterEditAccess,
  toRosterEditorContext,
} from "@/lib/roster-auth";
import type { RosterMemberEdit } from "@/lib/roster-types";
import { getRosterById } from "@/lib/rosters-store";

export function parseRosterId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

type AuthorizeResult =
  | { error: NextResponse }
  | {
      roster: NonNullable<Awaited<ReturnType<typeof getRosterById>>>;
      access: Awaited<ReturnType<typeof getRosterEditAccess>>;
      userId: number;
    };

export async function authorizeRosterMemberAction(
  request: Request,
  rosterId: number,
  mode: "read" | "write" | "staff-fields",
): Promise<AuthorizeResult> {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return {
      error: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }

  const roster = await getRosterById(rosterId);
  if (!roster) {
    return {
      error: NextResponse.json({ error: "Roster not found." }, { status: 404 }),
    };
  }

  const access = await getRosterEditAccess(
    roster.slug,
    toRosterEditorContext(ctx),
  );

  if (mode === "read" && !access.canEdit && !access.canViewHidden) {
    return {
      error: NextResponse.json({ error: "Forbidden." }, { status: 403 }),
    };
  }

  if (mode === "write" && !access.canEdit) {
    return {
      error: NextResponse.json({ error: "Forbidden." }, { status: 403 }),
    };
  }

  if (mode === "staff-fields" && !access.canEditStaffFields) {
    return {
      error: NextResponse.json({ error: "Forbidden." }, { status: 403 }),
    };
  }

  return { roster, access, userId: ctx.userId };
}

export function filterMemberEditForAccess(
  edit: RosterMemberEdit,
  slug: string,
  access: Awaited<ReturnType<typeof getRosterEditAccess>>,
): RosterMemberEdit {
  if (access.canEditStaffFields) return edit;

  const allowed: RosterMemberEdit = {};

  if (slug === "police") {
    if ("callsign" in edit) allowed.callsign = edit.callsign;
    if ("badgeNumber" in edit) allowed.badgeNumber = edit.badgeNumber;
    return allowed;
  }

  if ("rank" in edit) allowed.rank = edit.rank;

  return allowed;
}
