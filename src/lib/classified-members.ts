import { listProfileAccolades } from "@/lib/accolades-store";
import { resolveDisplayName } from "@/lib/classified-display";
import type { GuildDirectoryEntry } from "@/lib/guild-directory";
import { isRedactedAccolade } from "@/lib/manual-accolades";
import type { ProfileUserCard } from "@/lib/profile-types";
import type { RosterMemberCard } from "@/lib/roster-types";
import type { MemberListItem } from "@/lib/staff-users";

export type ClassifiedDisplayUser = {
  id?: number;
  discordId: string;
  name: string;
};

export type ClassifiedDisplayName = {
  name: string;
  isClassified: boolean;
};

export function isClassifiedInDirectory(
  discordId: string,
  directory: Map<string, GuildDirectoryEntry>,
): boolean {
  return directory.get(discordId)?.isClassified ?? false;
}

async function hasManualClassifiedAccolade(userId: number): Promise<boolean> {
  const accolades = await listProfileAccolades(userId);
  return accolades.some((accolade) => isRedactedAccolade(accolade.label));
}

export async function resolveClassifiedDisplayName(
  user: ClassifiedDisplayUser,
  directory: Map<string, GuildDirectoryEntry>,
  viewerDiscordId: string | null,
): Promise<ClassifiedDisplayName> {
  const isClassified =
    isClassifiedInDirectory(user.discordId, directory) ||
    (user.id ? await hasManualClassifiedAccolade(user.id) : false);

  return {
    name: resolveDisplayName(
      user.name,
      isClassified,
      user.discordId,
      viewerDiscordId,
      { revealToSelf: true },
    ),
    isClassified,
  };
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
