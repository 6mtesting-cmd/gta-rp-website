import { NextResponse } from "next/server";

import {
  resolveRosterMemberRank,
  resolveRosterMemberSnapshot,
} from "@/lib/roster-member-resolve";
import { validateRosterMemberAddFields } from "@/lib/roster-member-validation";
import {
  authorizeRosterMemberAction,
  parseRosterId,
} from "@/lib/roster-api-auth";
import { addRosterMember } from "@/lib/rosters-store";
import { fireWebhookEvent } from "@/lib/discord-webhook";

type RouteContext = { params: Promise<{ id: string }> };

const DISCORD_ID = /^\d{17,20}$/;

export async function POST(request: Request, context: RouteContext) {
  const { id: rawId } = await context.params;
  const rosterId = parseRosterId(rawId);
  if (rosterId === null) {
    return NextResponse.json({ error: "Invalid roster id." }, { status: 400 });
  }

  const auth = await authorizeRosterMemberAction(request, rosterId, "write");
  if ("error" in auth) return auth.error;
  if (!auth.access.canAddRemove) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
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

  const discordId = (body as { discordId?: unknown })?.discordId;
  if (typeof discordId !== "string" || !DISCORD_ID.test(discordId)) {
    return NextResponse.json(
      { error: "A valid Discord ID is required." },
      { status: 400 },
    );
  }

  const fieldResult = validateRosterMemberAddFields(body);
  if (!fieldResult.ok) {
    return NextResponse.json({ error: fieldResult.error }, { status: 400 });
  }

  const snapshot = await resolveRosterMemberSnapshot(discordId);
  const rank = await resolveRosterMemberRank(auth.roster.slug, snapshot);

  try {
    const result = await addRosterMember(
      auth.roster.id,
      {
        discordId,
        displayName: snapshot.displayName,
        image: snapshot.image,
        rank,
        callsign: fieldResult.fields.callsign,
        badgeNumber: fieldResult.fields.badgeNumber,
        notes: auth.access.canEditStaffFields ? fieldResult.fields.notes : null,
      },
      auth.userId,
    );

    if (!result.ok) {
      return NextResponse.json(
        { error: "Already on this roster." },
        { status: 409 },
      );
    }

    void fireWebhookEvent("roster.member_added", {
      title: "Roster member added",
      fields: [
        { name: "Roster", value: auth.roster.name, inline: true },
        { name: "Member", value: snapshot.displayName, inline: true },
        ...(rank ? [{ name: "Rank", value: rank, inline: true }] : []),
        ...(fieldResult.fields.callsign
          ? [{ name: "Callsign", value: fieldResult.fields.callsign, inline: true }]
          : []),
        ...(fieldResult.fields.badgeNumber
          ? [
              {
                name: "Badge",
                value: fieldResult.fields.badgeNumber,
                inline: true,
              },
            ]
          : []),
      ],
      footer: "Roster updated",
    });
  } catch (error) {
    console.error("Failed to add roster member:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true, rank });
}
