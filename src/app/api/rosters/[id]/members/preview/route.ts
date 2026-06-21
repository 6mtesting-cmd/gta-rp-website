import { NextResponse } from "next/server";

import { getViewerContextFromRequest } from "@/lib/permissions";
import {
  resolveRosterMemberRank,
  resolveRosterMemberSnapshot,
} from "@/lib/roster-member-resolve";
import { getRosterById, isOnRoster } from "@/lib/rosters-store";

type RouteContext = { params: Promise<{ id: string }> };

const DISCORD_ID = /^\d{17,20}$/;

function parseId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

export async function GET(request: Request, context: RouteContext) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!ctx.isStaff) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { id: rawId } = await context.params;
  const rosterId = parseId(rawId);
  if (rosterId === null) {
    return NextResponse.json({ error: "Invalid roster id." }, { status: 400 });
  }

  const discordId = new URL(request.url).searchParams.get("discordId")?.trim();
  if (!discordId || !DISCORD_ID.test(discordId)) {
    return NextResponse.json(
      { error: "A valid Discord ID is required." },
      { status: 400 },
    );
  }

  const roster = await getRosterById(rosterId);
  if (!roster) {
    return NextResponse.json({ error: "Roster not found." }, { status: 404 });
  }

  if (await isOnRoster(rosterId, discordId)) {
    return NextResponse.json(
      { error: "Already on this roster." },
      { status: 409 },
    );
  }

  const snapshot = await resolveRosterMemberSnapshot(discordId);
  const rank = await resolveRosterMemberRank(roster.slug, snapshot);

  return NextResponse.json({
    discordId,
    displayName: snapshot.displayName,
    image: snapshot.image,
    rank,
  });
}
