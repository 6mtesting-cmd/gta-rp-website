import { getFederalJudgeRoleId } from "@/lib/discord-doj";
import type { PermissionScope } from "@/lib/permission-scopes";

export const FEDERAL_JUDGE_PERMISSION_ROLE = "FEDERAL_JUDGE" as const;

export type CourtPermissionRoleKey = typeof FEDERAL_JUDGE_PERMISSION_ROLE;

export type CourtPermissionRole = {
  key: CourtPermissionRoleKey;
  label: string;
  discordRoleId: string;
  scopes: PermissionScope[];
};

export const COURT_PERMISSION_ROLES: CourtPermissionRole[] = [
  {
    key: FEDERAL_JUDGE_PERMISSION_ROLE,
    label: "Federal Judge",
    discordRoleId: getFederalJudgeRoleId(),
    scopes: ["court.review", "court.manage"],
  },
];

export const COURT_PERMISSION_ROLE_KEYS = COURT_PERMISSION_ROLES.map(
  (role) => role.key,
);

const courtRoleByKey = new Map(
  COURT_PERMISSION_ROLES.map((role) => [role.key, role]),
);

const courtRoleByDiscordId = new Map(
  COURT_PERMISSION_ROLES.map((role) => [role.discordRoleId, role]),
);

export function isCourtPermissionRoleKey(
  value: string,
): value is CourtPermissionRoleKey {
  return courtRoleByKey.has(value as CourtPermissionRoleKey);
}

export function formatCourtPermissionRoleDisplay(
  role: CourtPermissionRoleKey,
): string {
  return courtRoleByKey.get(role)?.label ?? role;
}

export function resolveCourtPermissionRoles(
  discordRoleIds: string[],
): CourtPermissionRoleKey[] {
  const keys: CourtPermissionRoleKey[] = [];
  for (const roleId of discordRoleIds) {
    const role = courtRoleByDiscordId.get(roleId);
    if (role) keys.push(role.key);
  }
  return keys;
}
