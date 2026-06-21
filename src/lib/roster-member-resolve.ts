import {
  fetchGuildMember,
  resolveUserAvatar,
  discordAvatarUrl,
  type DiscordOAuthUser,
} from "@/lib/discord-oauth";
import { resolveRosterRankFromDiscordRoles } from "@/lib/roster-discord-rank";

const DISCORD_API = "https://discord.com/api/v10";

export type RosterMemberSnapshot = {
  displayName: string;
  image: string | null;
  memberRoleIds: string[] | null;
};

export async function resolveRosterMemberSnapshot(
  discordId: string,
): Promise<RosterMemberSnapshot> {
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

export async function resolveRosterMemberRank(
  rosterSlug: string,
  snapshot: RosterMemberSnapshot,
): Promise<string | null> {
  if (snapshot.memberRoleIds === null) return null;
  return resolveRosterRankFromDiscordRoles(rosterSlug, snapshot.memberRoleIds);
}
