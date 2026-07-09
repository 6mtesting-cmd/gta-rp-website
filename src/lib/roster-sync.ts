import { syncDirectoryUserFromRosterMember } from "@/lib/directory-users";
import { resolveProfileAvatarUrl } from "@/lib/staff-users";
import { fetchRosterMembers } from "@/lib/discord-roster";
import { getRosterDiscordRoleIds } from "@/lib/roster-discord-rank";
import { isAutoSyncedRoster } from "@/lib/roster-auth";
import {
  addRosterMember,
  getRosterBySlug,
  getRosterMembers,
  removeRosterMember,
  removeRosterMemberFromRoster,
  syncRosterMemberFromDiscord,
  type RosterMemberRow,
} from "@/lib/rosters-store";
import type { Roster } from "@/lib/roster-types";

const SYNC_INTERVAL_MS = 60 * 1000;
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
  if (discordMembers.length === 0 && existing.length > 0) {
    console.error(
      `Refusing to prune ${roster.slug} roster because Discord returned no matching members.`,
    );
    return;
  }

  const byDiscordId = new Map<string, RosterMemberRow>(
    existing.map((member) => [member.discordId, member]),
  );

  const activeDiscordIds = new Set<string>();

  for (const discordMember of discordMembers) {
    activeDiscordIds.add(discordMember.id);

    const user = await syncDirectoryUserFromRosterMember({
      id: discordMember.id,
      name: discordMember.name,
      avatarUrl: discordMember.avatarUrl,
    });
    const avatarUrl =
      resolveProfileAvatarUrl(user) ?? discordMember.avatarUrl;

    const current = byDiscordId.get(discordMember.id);
    if (!current) {
      await addRosterMember(
        roster.id,
        {
          discordId: discordMember.id,
          displayName: discordMember.name,
          image: avatarUrl,
          rank: discordMember.roleName,
        },
        null,
      );
      continue;
    }

    await syncRosterMemberFromDiscord(current.id, {
      displayName: discordMember.name,
      image: avatarUrl,
      rank: discordMember.roleName,
    });
  }

  for (const member of existing) {
    if (activeDiscordIds.has(member.discordId)) continue;
    await removeRosterMember(member.id);
  }
}

export async function pruneAutoRosterMembership(
  discordId: string,
  memberRoleIds: string[],
): Promise<void> {
  for (const slug of ["staff", "police"] as const) {
    const allowedRoleIds = getRosterDiscordRoleIds(slug);
    if (!allowedRoleIds) continue;

    const stillEligible = memberRoleIds.some((roleId) =>
      allowedRoleIds.includes(roleId),
    );
    if (stillEligible) continue;

    const roster = await getRosterBySlug(slug);
    if (!roster) continue;

    await removeRosterMemberFromRoster(roster.id, discordId);
  }
}
