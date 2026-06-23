import { parseRoleIds } from "./discord-roster";

const DEFAULT_OG_ROLE_ID = "1450687720887291985";

export function getOgRoleIds(): string[] {
  const configured =
    process.env.DISCORD_OG_ROLE_ID?.trim() || DEFAULT_OG_ROLE_ID;
  return parseRoleIds(configured, configured);
}

export function hasOgDiscordRole(roleIds: string[] | undefined): boolean {
  if (!roleIds?.length) return false;
  const og = new Set(getOgRoleIds());
  return roleIds.some((roleId) => og.has(roleId));
}
