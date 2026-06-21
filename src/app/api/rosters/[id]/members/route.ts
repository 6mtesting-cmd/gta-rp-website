import { NextResponse } from "next/server";

import { getViewerContextFromRequest } from "@/lib/permissions";
import { addRosterMember, getRosterById } from "@/lib/rosters-store";
import { fireWebhookEvent } from "@/lib/discord-webhook";
import {
  fetchGuildMember,
  resolveUserAvatar,
  discordAvatarUrl,
  type DiscordOAuthUser,
} from "@/lib/discord-oauth";
import { resolveRosterRankFromDiscordRoles } from "@/lib/roster-discord-rank";

type RouteContext = { params: Promise<{ id: string }> };

const DISCORD_ID = /^\d{17,20}$/;
const DISCORD_API = "https://discord.com/api/v10";

function parseId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

type Snapshot = {
  displayName: string;
  image: string | null;
  memberRoleIds: string[] | null;
};

// Resolves a name/avatar snapshot for a Discord ID: prefer the guild member
// (server nick + per-guild avatar), fall back to the global user, then to the
// raw ID with no avatar. Never throws — a degraded snapshot is acceptable.
async function resolveSnapshot(discordId: string): Promise<Snapshot> {
  const botToken = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID;

  if (!botToken || !guildId) {
    return { displayName: discordId, image: null, memberRoleIds: null };
  }

  try {
    const member = await fetchGuildMember(botToken, guildId, discordId);
    if (member) {
      return {
        displayName:
          member.nick ?? member.user.global_name ?? member.user.username,
        image: resolveUserAvatar({
          userId: discordId,
          userAvatar: member.user.avatar,
          guildId,
          memberAvatar: member.avatar,
        }),
        memberRoleIds: member.roles,
      };
    }
  } catch {
    // Fall through to the global-user lookup.
  }

  try {
    const response = await fetch(`${DISCORD_API}/users/${discordId}`, {
      headers: { Authorization: `Bot ${botToken}` },
    });
    if (response.ok) {
      const user = (await response.json()) as DiscordOAuthUser;
      return {
        displayName: user.global_name ?? user.username,
        image: discordAvatarUrl(discordId, user.avatar),
        memberRoleIds: null,
      };
    }
  } catch {
    // Fall through to the raw-ID snapshot.
  }

  return { displayName: discordId, image: null, memberRoleIds: null };
}

export async function POST(request: Request, context: RouteContext) {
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

  const roster = await getRosterById(rosterId);
  if (!roster) {
    return NextResponse.json({ error: "Roster not found." }, { status: 404 });
  }

  const snapshot = await resolveSnapshot(discordId);
  const rank =
    snapshot.memberRoleIds === null
      ? null
      : await resolveRosterRankFromDiscordRoles(
          roster.slug,
          snapshot.memberRoleIds,
        );

  try {
    const result = await addRosterMember(
      roster.id,
      {
        discordId,
        displayName: snapshot.displayName,
        image: snapshot.image,
        rank,
      },
      ctx.userId,
    );

    if (!result.ok) {
      return NextResponse.json(
        { error: "Already on this roster." },
        { status: 409 },
      );
    }

    // Fire-and-forget: notify subscribed Discord webhooks. Never throws.
    void fireWebhookEvent("roster.member_added", {
      title: "Roster member added",
      fields: [
        { name: "Roster", value: roster.name, inline: true },
        { name: "Member", value: snapshot.displayName, inline: true },
        ...(rank ? [{ name: "Rank", value: rank, inline: true }] : []),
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
