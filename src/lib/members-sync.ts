import { fetchAllGuildMembers } from "@/lib/discord-roster";
import { resolveUserAvatar } from "@/lib/discord-oauth";
import {
  deriveRoleFromIds,
  getCommunityDiscordRoleIds,
} from "@/lib/roles";
import { upsertDirectoryMemberFromDiscord } from "@/lib/staff-users";

const SYNC_INTERVAL_MS = 5 * 60 * 1000;
let lastSyncedAt = 0;

export async function maybeSyncMembersFromDiscord(): Promise<void> {
  if (Date.now() - lastSyncedAt < SYNC_INTERVAL_MS) return;

  lastSyncedAt = Date.now();

  try {
    await syncMembersFromDiscord();
  } catch (error) {
    console.error("Failed to sync members from Discord:", error);
  }
}

async function syncMembersFromDiscord(): Promise<void> {
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!botToken || !guildId) return;

  const communityRoleIds = new Set(getCommunityDiscordRoleIds());
  const members = await fetchAllGuildMembers(botToken, guildId, true);

  const upserts: Promise<unknown>[] = [];

  for (const member of members) {
    if (member.user.bot) continue;
    if (!member.roles.some((roleId) => communityRoleIds.has(roleId))) continue;

    const name =
      member.nick?.trim() ||
      member.user.global_name?.trim() ||
      member.user.username;

    upserts.push(
      upsertDirectoryMemberFromDiscord({
        id: member.user.id,
        name,
        role: deriveRoleFromIds(member.roles),
        image: resolveUserAvatar({
          userId: member.user.id,
          userAvatar: member.user.avatar,
          guildId,
          memberAvatar: member.avatar,
        }),
        serverJoinDate: member.joined_at ?? null,
      }),
    );

    if (upserts.length >= 25) {
      await Promise.all(upserts);
      upserts.length = 0;
    }
  }

  if (upserts.length > 0) {
    await Promise.all(upserts);
  }
}
