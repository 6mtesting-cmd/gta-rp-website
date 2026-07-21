import { parseRoleIds } from "@/lib/discord-roster";

const DEFAULT_FEDERAL_JUDGE_ROLE_ID = "1399241054129229914";
const DEFAULT_GOVERNOR_ROLE_ID = "1518054335244664907";
const DEFAULT_LIEUTENANT_GOVERNOR_ROLE_ID = "1529246022814007327";
const DEFAULT_MAYOR_ROLE_ID = "1510409929112944842";

function envRoleId(key: string, fallback: string): string {
  return process.env[key]?.trim() || fallback;
}

export function getFederalJudgeRoleId(): string {
  return envRoleId(
    "DISCORD_DOJ_FEDERAL_JUDGE_ROLE_ID",
    DEFAULT_FEDERAL_JUDGE_ROLE_ID,
  );
}

/** DOJ roles in seniority order (highest first). Excludes elected officials. */
export function getDojRoleIds(): string[] {
  const configured = process.env.DISCORD_DOJ_ROLE_IDS?.trim();
  if (configured) {
    return parseRoleIds(configured, configured);
  }

  return [getFederalJudgeRoleId()];
}

/** Governor, Lieutenant Governor, and Mayor — elected officials, not DOJ. Details only on profiles. */
export function getElectedOfficialRoleIds(): string[] {
  const configured = process.env.DISCORD_ELECTED_OFFICIAL_ROLE_IDS?.trim();
  if (configured) {
    return parseRoleIds(configured, configured);
  }

  return [
    envRoleId("DISCORD_DOJ_GOVERNOR_ROLE_ID", DEFAULT_GOVERNOR_ROLE_ID),
    envRoleId(
      "DISCORD_DOJ_LIEUTENANT_GOVERNOR_ROLE_ID",
      DEFAULT_LIEUTENANT_GOVERNOR_ROLE_ID,
    ),
    envRoleId("DISCORD_DOJ_MAYOR_ROLE_ID", DEFAULT_MAYOR_ROLE_ID),
  ];
}
