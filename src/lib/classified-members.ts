import {
  resolveDisplayName,
} from "@/lib/classified-display";
import {
  isGuildDirectoryUnavailable,
  type GuildDirectoryEntry,
} from "@/lib/guild-directory";
import type { ProfileUserCard } from "@/lib/profile-types";
import type { RosterMemberCard } from "@/lib/roster-types";
import type { MemberListItem } from "@/lib/staff-users";

export function hasClassifiedDirectoryEntry(
  discordId: string,
  directory: Map<string, GuildDirectoryEntry>,
): boolean {
  return directory.get(discordId)?.isClassified ?? false;
}

export function isClassifiedInDirectory(
  discordId: string,
  directory: Map<string, GuildDirectoryEntry>,
): boolean {
  if (isGuildDirectoryUnavailable(directory)) {
    return true;
  }
  return hasClassifiedDirectoryEntry(discordId, directory);
}

export function enrichMembersWithClassifiedStatus(
  members: MemberListItem[],
  directory: Map<string, GuildDirectoryEntry>,
): MemberListItem[] {
  return members.map((member) => {
    const isClassified = isClassifiedInDirectory(member.discordId, directory);
    return {
      ...member,
      isClassified,
      name: resolveDisplayName(
        member.name,
        isClassified,
        member.discordId,
        null,
      ),
    };
  });
}

export function enrichProfileUserCards(
  users: ProfileUserCard[],
  directory: Map<string, GuildDirectoryEntry>,
): ProfileUserCard[] {
  return users.map((user) => {
    const isClassified = isClassifiedInDirectory(user.discordId, directory);
    return {
      ...user,
      isClassified,
      name: resolveDisplayName(user.name, isClassified, user.discordId, null),
    };
  });
}

export function enrichRosterMembers(
  members: RosterMemberCard[],
  directory: Map<string, GuildDirectoryEntry>,
): RosterMemberCard[] {
  return members.map((member) => {
    const isClassified = isClassifiedInDirectory(member.discordId, directory);
    return {
      ...member,
      isClassified,
      name: resolveDisplayName(
        member.name,
        isClassified,
        member.discordId,
        null,
      ),
    };
  });
}
