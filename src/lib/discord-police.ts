import { parseRoleIds } from "@/lib/discord-roster";

const DEFAULT_POLICE_ROLE_IDS = [
  "1399256969445118002", // Chief
  "1523483446327115918", // Deputy Chief
  "1399432507333545994", // Assistant Chief
  "1523483285630615713", // Commander
  "1523483264436670504", // Captain
  "1399255487807098961", // Command
  "1399245689527074846", // Supervision
  "1399243655298023444", // Officer tier
  "1399255196277673994",
  "1399242348688441344",
];

/** Chief, Deputy Chief, and Assistant Chief — minimum tier to manage the police roster. */
const DEFAULT_POLICE_COMMAND_ROLE_IDS = DEFAULT_POLICE_ROLE_IDS.slice(0, 3);

function policeHierarchyIndex(roleId: string): number {
  const index = DEFAULT_POLICE_ROLE_IDS.indexOf(roleId);
  return index === -1 ? DEFAULT_POLICE_ROLE_IDS.length : index;
}

function sortPoliceRoleIdsByHierarchy(roleIds: string[]): string[] {
  return [...new Set(roleIds)].sort(
    (a, b) => policeHierarchyIndex(a) - policeHierarchyIndex(b),
  );
}

function getConfiguredPoliceRoleIds(): string[] | null {
  const configured = process.env.DISCORD_POLICE_ROLE_IDS?.trim();
  return configured ? parseRoleIds(configured, configured) : null;
}

export function getPoliceRoleIds() {
  const configuredIds = getConfiguredPoliceRoleIds() ?? DEFAULT_POLICE_ROLE_IDS;
  const merged = [...new Set([...configuredIds, ...DEFAULT_POLICE_ROLE_IDS])];

  return sortPoliceRoleIdsByHierarchy(merged);
}

export function getPoliceCommandRoleIds() {
  const configured = process.env.DISCORD_POLICE_COMMAND_ROLE_IDS?.trim();
  if (configured) {
    return parseRoleIds(configured, configured);
  }

  const configuredPoliceRoles = getConfiguredPoliceRoleIds();
  if (configuredPoliceRoles && configuredPoliceRoles.length >= 3) {
    return configuredPoliceRoles.slice(0, 3);
  }

  const roles = getPoliceRoleIds();
  if (roles.length >= 3) {
    return roles.slice(0, 3);
  }

  return DEFAULT_POLICE_COMMAND_ROLE_IDS;
}

export function memberHasPoliceCommand(memberRoleIds: string[]): boolean {
  const command = new Set(getPoliceCommandRoleIds());
  return memberRoleIds.some((roleId) => command.has(roleId));
}
