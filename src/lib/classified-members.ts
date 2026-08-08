import {
  resolveDisplayName,
} from "@/lib/classified-display";
import type { GuildDirectoryEntry } from "@/lib/guild-directory";
import type { ProfileUserCard } from "@/lib/profile-types";
import type { RosterMemberCard } from "@/lib/roster-types";
import type { MemberListItem } from "@/lib/staff-users";

type EnrichRosterMembersOptions = {
  revealSensitiveDetails?: boolean;
};

function comparePublicMembers(a: MemberListItem, b: MemberListItem): number {
  const byName = a.name.localeCompare(b.name, undefined, {
    sensitivity: "base",
  });
  if (byName !== 0) return byName;
  return a.discordId.localeCompare(b.discordId, undefined, {
    sensitivity: "base",
  });
}

export function isClassifiedInDirectory(
  discordId: string,
  directory: Map<string, GuildDirectoryEntry>,
): boolean {
  return directory.get(discordId)?.isClassified ?? false;
}

export function matchesPublicMemberSearch(
  member: MemberListItem,
  query: string,
): boolean {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;

  return (
    member.name.toLowerCase().includes(trimmed) ||
    member.discordId.toLowerCase().includes(trimmed)
  );
}

export function enrichMembersWithClassifiedStatus(
  members: MemberListItem[],
  directory: Map<string, GuildDirectoryEntry>,
): MemberListItem[] {
  return members
    .map((member) => {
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
        image: isClassified ? null : member.image,
        role: isClassified ? null : member.role,
        roleColor: isClassified ? null : member.roleColor,
      };
    })
    .sort(comparePublicMembers);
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
      image: isClassified ? null : user.image,
    };
  });
}

export function enrichRosterMembers(
  members: RosterMemberCard[],
  directory: Map<string, GuildDirectoryEntry>,
  options: EnrichRosterMembersOptions = {},
): RosterMemberCard[] {
  return members.map((member) => {
    const isClassified = isClassifiedInDirectory(member.discordId, directory);
    const redactDetails = isClassified && !options.revealSensitiveDetails;
    return {
      ...member,
      isClassified,
      name: resolveDisplayName(
        member.name,
        isClassified,
        member.discordId,
        null,
      ),
      image: isClassified ? null : member.image,
      roleColor: isClassified ? null : member.roleColor,
      rank: redactDetails ? null : member.rank,
      callsign: redactDetails ? null : member.callsign,
      badgeNumber: redactDetails ? null : member.badgeNumber,
      notes: redactDetails ? null : member.notes,
      status: redactDetails ? "active" : member.status,
    };
  });
}
