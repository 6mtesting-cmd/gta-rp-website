import { getDojRoleIds, getElectedOfficialRoleIds } from "./discord-doj";
import { getOgRoleIds } from "./discord-og";
import { getPoliceRoleIds } from "./discord-police";
import { roleColorHex } from "./discord-roster";
import { getStaffRoleIds } from "./discord-staff";
import {
  formatRoleDisplay,
  getDiscordRoles,
  isStaffRole,
  type StaffRole,
} from "./roles";

const PROFILE_HIDDEN_STAFF_ROLE_IDS = new Set([
  getDiscordRoles().FOUNDER,
  getDiscordRoles().CO_FOUNDER,
]);

export type ProfileRank = {
  name: string;
  color: string | null;
  roleId?: string | null;
};

export function isHiddenProfileStaffRank(rank: ProfileRank | null): boolean {
  if (!rank) return false;
  if (rank.roleId && PROFILE_HIDDEN_STAFF_ROLE_IDS.has(rank.roleId)) {
    return true;
  }
  return rank.name === "Founder" || rank.name === "Co Founder";
}

export function visibleProfileStaffRank(
  rank: ProfileRank | null,
): ProfileRank | null {
  return isHiddenProfileStaffRank(rank) ? null : rank;
}

type GuildRoleLike = {
  id: string;
  name: string;
  color: number;
  position: number;
};

export function resolveTopRankInRoleSet(
  memberRoleIds: string[],
  allowedRoleIds: string[],
  guildRoles: GuildRoleLike[],
): ProfileRank | null {
  if (allowedRoleIds.length === 0 || guildRoles.length === 0) return null;

  const allowed = new Set(allowedRoleIds);
  const top = guildRoles
    .filter((role) => allowed.has(role.id) && memberRoleIds.includes(role.id))
    .sort((a, b) => b.position - a.position)[0];

  if (!top) return null;

  return {
    name: top.name,
    color: roleColorHex(top.color),
    roleId: top.id,
  };
}

export function resolveProfileStaffRank(
  memberRoleIds: string[],
  guildRoles: GuildRoleLike[],
  storedRole: StaffRole | null,
): ProfileRank | null {
  const fromDiscord = resolveTopRankInRoleSet(
    memberRoleIds,
    getStaffRoleIds(),
    guildRoles,
  );
  if (fromDiscord) return fromDiscord;

  if (!storedRole || storedRole === "MEMBER") return null;

  return {
    name: formatRoleDisplay(storedRole),
    color: null,
    roleId: getDiscordRoles()[storedRole],
  };
}

export function resolveProfileLeoRank(
  memberRoleIds: string[],
  guildRoles: GuildRoleLike[],
): ProfileRank | null {
  return resolveTopRankInRoleSet(
    memberRoleIds,
    getPoliceRoleIds(),
    guildRoles,
  );
}

export function resolveProfileDojRank(
  memberRoleIds: string[],
  guildRoles: GuildRoleLike[],
): ProfileRank | null {
  return resolveTopRankInRoleSet(
    memberRoleIds,
    getDojRoleIds(),
    guildRoles,
  );
}

export function resolveProfileElectedOfficial(
  memberRoleIds: string[],
  guildRoles: GuildRoleLike[],
): ProfileRank | null {
  return resolveTopRankInRoleSet(
    memberRoleIds,
    getElectedOfficialRoleIds(),
    guildRoles,
  );
}

export function resolveProfileOgRank(
  memberRoleIds: string[],
  guildRoles: GuildRoleLike[],
): ProfileRank | null {
  return resolveTopRankInRoleSet(
    memberRoleIds,
    getOgRoleIds(),
    guildRoles,
  );
}

export function storedStaffRank(storedRole: string | null): ProfileRank | null {
  if (!isStaffRole(storedRole) || storedRole === "MEMBER") return null;
  return {
    name: formatRoleDisplay(storedRole),
    color: null,
    roleId: getDiscordRoles()[storedRole],
  };
}
