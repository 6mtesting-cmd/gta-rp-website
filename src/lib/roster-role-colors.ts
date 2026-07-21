import { getDiscordGuildRoles } from "./discord-guild-roles";
import { roleColorHex } from "./discord-roster";
import { getRosterDiscordRoleIds } from "./roster-discord-rank";

export type RosterRankColorMap = Record<string, string | null>;

export async function fetchRosterRankColorMap(
  slug: string,
): Promise<RosterRankColorMap> {
  const roleIds = getRosterDiscordRoleIds(slug);
  if (!roleIds?.length) return {};

  const roles = await getDiscordGuildRoles();
  if (roles.length === 0) return {};

  const allowed = new Set(roleIds);
  const map: RosterRankColorMap = {};

  for (const role of roles) {
    if (!allowed.has(role.id)) continue;
    map[role.name] = roleColorHex(role.color);
  }

  return map;
}

export function rosterMemberAccentColor(
  slug: string,
  dir:
    | {
        roleColor: string | null;
        leoRoleColor: string | null;
      }
    | undefined,
): string | null {
  if (!dir) return null;
  if (slug === "police") return dir.leoRoleColor;
  return dir.roleColor;
}
