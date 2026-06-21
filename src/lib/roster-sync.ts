import { fetchRosterMembers } from "@/lib/discord-roster";
import { getRosterDiscordRoleIds } from "@/lib/roster-discord-rank";
import { isAutoSyncedRoster } from "@/lib/roster-auth";
import {
  addRosterMember,
  getRosterMembers,
  syncRosterMemberFromDiscord,
  type RosterMemberRow,
} from "@/lib/rosters-store";
import type { Roster } from "@/lib/roster-types";

const SYNC_INTERVAL_MS = 5 * 60 * 1000;
const lastSyncedAt = new Map<string, number>();

export async function maybeSyncAutoRoster(roster: Roster): Promise<void> {
  if (!isAutoSyncedRoster(roster.slug)) return;

  const last = lastSyncedAt.get(roster.slug) ?? 0;
  if (Date.now() - last < SYNC_INTERVAL_MS) return;

  lastSyncedAt.set(roster.slug, Date.now());

  try {
    await syncAutoRosterFromDiscord(roster);
  } catch (error) {
    console.error(`Failed to sync ${roster.slug} roster from Discord:`, error);
  }
}

export async function syncAutoRosterFromDiscord(roster: Roster): Promise<void> {
  const roleIds = getRosterDiscordRoleIds(roster.slug);
  if (!roleIds) return;

  const discordMembers = await fetchRosterMembers({
    roleIds,
    categoryResolver: () => "active",
    defaultCategory: "active",
    live: true,
  });

  const existing = await getRosterMembers(roster.id);
  const byDiscordId = new Map<string, RosterMemberRow>(
    existing.map((member) => [member.discordId, member]),
  );

  for (const discordMember of discordMembers) {
    const current = byDiscordId.get(discordMember.id);
    if (!current) {
      await addRosterMember(
        roster.id,
        {
          discordId: discordMember.id,
          displayName: discordMember.name,
          image: discordMember.avatarUrl,
          rank: discordMember.roleName,
        },
        null,
      );
      continue;
    }

    await syncRosterMemberFromDiscord(current.id, {
      displayName: discordMember.name,
      image: discordMember.avatarUrl,
      rank: discordMember.roleName,
    });
  }
}
