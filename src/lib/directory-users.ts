import { fetchGuildMember } from "@/lib/discord-oauth";
import { resolveRosterMemberSnapshot } from "@/lib/roster-member-resolve";
import { isOnAnyPublicRoster } from "@/lib/rosters-store";
import { deriveRoleFromIds } from "@/lib/roles";
import {
  getStaffUserByDiscordId,
  upsertDirectoryMemberFromDiscord,
  type StaffUser,
} from "@/lib/staff-users";

export async function syncDirectoryUserFromRosterMember(member: {
  id: string;
  name: string;
  avatarUrl: string;
}): Promise<StaffUser> {
  const existing = await getStaffUserByDiscordId(member.id);

  return upsertDirectoryMemberFromDiscord({
    id: member.id,
    name: member.name,
    role: existing?.role ?? null,
    image: member.avatarUrl,
    serverJoinDate: existing?.serverJoinDate ?? null,
  });
}

export async function ensureDirectoryUserFromDiscord(
  discordId: string,
): Promise<StaffUser | null> {
  const existing = await getStaffUserByDiscordId(discordId);
  if (existing) return existing;

  const onRoster = await isOnAnyPublicRoster(discordId);
  if (!onRoster) return null;

  const snapshot = await resolveRosterMemberSnapshot(discordId);
  const role = snapshot.memberRoleIds
    ? deriveRoleFromIds(snapshot.memberRoleIds)
    : null;

  let serverJoinDate: string | null = null;
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (botToken && guildId) {
    try {
      const member = await fetchGuildMember(botToken, guildId, discordId);
      serverJoinDate = member?.joined_at ?? null;
    } catch {
      // Profile can still render without join date.
    }
  }

  return upsertDirectoryMemberFromDiscord({
    id: discordId,
    name: snapshot.displayName,
    role,
    image: snapshot.image,
    serverJoinDate,
  });
}
