import { parseRoleIds } from "@/lib/discord-roster";

function envRoleId(key: string): string | null {
  const value = process.env[key]?.trim();
  return value || null;
}

/** DOJ roles in seniority order (highest first). Configure via env. */
export function getDojRoleIds(): string[] {
  const configured = process.env.DISCORD_DOJ_ROLE_IDS?.trim();
  if (configured) {
    return parseRoleIds(configured, configured);
  }

  return [
    envRoleId("DISCORD_DOJ_GOVERNOR_ROLE_ID"),
    envRoleId("DISCORD_DOJ_MAYOR_ROLE_ID"),
    envRoleId("DISCORD_DOJ_FEDERAL_JUDGE_ROLE_ID"),
  ].filter((id): id is string => Boolean(id));
}

/** Mayor and Governor — shown as "Elected Official" in profile details. */
export function getElectedOfficialRoleIds(): string[] {
  const configured = process.env.DISCORD_ELECTED_OFFICIAL_ROLE_IDS?.trim();
  if (configured) {
    return parseRoleIds(configured, configured);
  }

  return [
    envRoleId("DISCORD_DOJ_GOVERNOR_ROLE_ID"),
    envRoleId("DISCORD_DOJ_MAYOR_ROLE_ID"),
  ].filter((id): id is string => Boolean(id));
}
