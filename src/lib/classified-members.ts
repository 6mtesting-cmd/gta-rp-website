import {
  resolveDisplayName,
} from "@/lib/classified-display";
import { listRedactedAccoladeDiscordIds } from "@/lib/accolades-store";
import type { GuildDirectoryEntry } from "@/lib/guild-directory";
import type { ProfileUserCard } from "@/lib/profile-types";
import type { RosterMemberCard } from "@/lib/roster-types";
import type { MemberListItem } from "@/lib/staff-users";

export function isClassifiedInDirectory(
  discordId: string,
  directory: Map<string, GuildDirectoryEntry>,
): boolean {
  return directory.get(discordId)?.isClassified ?? false;
}

function collectDiscordIds(items: { discordId: string }[]): string[] {
  return items.map((item) => item.discordId);
}

function isClassifiedMember(
  discordId: string,
  directory: Map<string, GuildDirectoryEntry>,
  redactedAccoladeDiscordIds: Set<string>,
): boolean {
  return (
    redactedAccoladeDiscordIds.has(discordId) ||
    isClassifiedInDirectory(discordId, directory)
  );
}

export async function enrichMembersWithClassifiedStatus(
  members: MemberListItem[],
  directory: Map<string, GuildDirectoryEntry>,
): Promise<MemberListItem[]> {
  const redactedAccoladeDiscordIds = await listRedactedAccoladeDiscordIds(
    collectDiscordIds(members),
  );

  return members.map((member) => {
    const isClassified = isClassifiedMember(
      member.discordId,
      directory,
      redactedAccoladeDiscordIds,
    );
    return {
      ...member,
      isClassified,
      image: isClassified ? null : member.image,
      role: isClassified ? null : member.role,
      roleColor: isClassified ? null : member.roleColor,
      lastActive: isClassified ? null : member.lastActive,
      serverJoinDate: isClassified ? null : member.serverJoinDate,
      name: resolveDisplayName(
        member.name,
        isClassified,
        member.discordId,
        null,
      ),
    };
  });
}

export async function enrichProfileUserCards(
  users: ProfileUserCard[],
  directory: Map<string, GuildDirectoryEntry>,
): Promise<ProfileUserCard[]> {
  const redactedAccoladeDiscordIds = await listRedactedAccoladeDiscordIds(
    collectDiscordIds(users),
  );

  return users.map((user) => {
    const isClassified = isClassifiedMember(
      user.discordId,
      directory,
      redactedAccoladeDiscordIds,
    );
    return {
      ...user,
      isClassified,
      image: isClassified ? null : user.image,
      name: resolveDisplayName(user.name, isClassified, user.discordId, null),
    };
  });
}

export async function enrichRosterMembers(
  members: RosterMemberCard[],
  directory: Map<string, GuildDirectoryEntry>,
): Promise<RosterMemberCard[]> {
  const redactedAccoladeDiscordIds = await listRedactedAccoladeDiscordIds(
    collectDiscordIds(members),
  );

  return members.map((member) => {
    const isClassified = isClassifiedMember(
      member.discordId,
      directory,
      redactedAccoladeDiscordIds,
    );
    return {
      ...member,
      isClassified,
      image: isClassified ? null : member.image,
      roleColor: isClassified ? null : member.roleColor,
      rank: isClassified ? null : member.rank,
      callsign: isClassified ? null : member.callsign,
      badgeNumber: isClassified ? null : member.badgeNumber,
      name: resolveDisplayName(
        member.name,
        isClassified,
        member.discordId,
        null,
      ),
    };
  });
}
