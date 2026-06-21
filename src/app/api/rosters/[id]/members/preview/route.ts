import { NextResponse } from "next/server";

import {
  authorizeRosterMemberAction,
  parseRosterId,
} from "@/lib/roster-api-auth";
import {
  resolveRosterMemberRank,
  resolveRosterMemberSnapshot,
} from "@/lib/roster-member-resolve";
import { isOnRoster } from "@/lib/rosters-store";

type RouteContext = { params: Promise<{ id: string }> };

const DISCORD_ID = /^\d{17,20}$/;

export async function GET(request: Request, context: RouteContext) {
  const { id: rawId } = await context.params;
  const rosterId = parseRosterId(rawId);
  if (rosterId === null) {
    return NextResponse.json({ error: "Invalid roster id." }, { status: 400 });
  }

  const auth = await authorizeRosterMemberAction(request, rosterId, "write");
  if ("error" in auth) return auth.error;

  const discordId = new URL(request.url).searchParams.get("discordId")?.trim();
  if (!discordId || !DISCORD_ID.test(discordId)) {
    return NextResponse.json(
      { error: "A valid Discord ID is required." },
      { status: 400 },
    );
  }

  if (await isOnRoster(rosterId, discordId)) {
    return NextResponse.json(
      { error: "Already on this roster." },
      { status: 409 },
    );
  }

  const snapshot = await resolveRosterMemberSnapshot(discordId);
  const rank = await resolveRosterMemberRank(auth.roster.slug, snapshot);

  return NextResponse.json({
    discordId,
    displayName: snapshot.displayName,
    image: snapshot.image,
    rank,
  });
}
