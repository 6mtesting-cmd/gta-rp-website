import { parseRoleIds } from "./discord-roster";

export function getOgRoleIds(): string[] {
  const configured = process.env.DISCORD_OG_ROLE_ID?.trim();
  if (!configured) return [];
  return parseRoleIds(configured, configured);
}

export function hasOgDiscordRole(roleIds: string[] | undefined): boolean {
  if (!roleIds?.length) return false;
  const og = new Set(getOgRoleIds());
  return roleIds.some((roleId) => og.has(roleId));
}
