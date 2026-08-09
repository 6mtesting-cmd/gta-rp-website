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

export type ProfileRank = {
  name: string;
  color: string | null;
  roleId?: string | null;
};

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
  const memberRoles = new Set(memberRoleIds);
  const hierarchyRank = (roleId: string) => {
    const index = allowedRoleIds.indexOf(roleId);
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  const top = guildRoles
    .filter((role) => allowed.has(role.id) && memberRoles.has(role.id))
    .sort((a, b) => {
      const rankA = hierarchyRank(a.id);
      const rankB = hierarchyRank(b.id);
      if (rankA !== rankB) return rankA - rankB;
      return b.position - a.position;
    })[0];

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
