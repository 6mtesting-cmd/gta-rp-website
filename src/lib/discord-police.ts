import { unstable_noStore as noStore } from "next/cache";

import {
  fetchRosterMembers,
  groupRosterMembers,
  parseRoleIds,
  type RosterMember,
} from "@/lib/discord-roster";

export type PoliceCategory =
  | "chief"
  | "assistantChief"
  | "command"
  | "supervision"
  | "officers";

export type DiscordPoliceMember = RosterMember & { category: PoliceCategory };

export type GroupedPoliceMembers = Record<PoliceCategory, DiscordPoliceMember[]>;

export const POLICE_CATEGORY_ORDER: PoliceCategory[] = [
  "chief",
  "assistantChief",
  "command",
  "supervision",
  "officers",
];

export const POLICE_CATEGORY_LABELS: Record<PoliceCategory, string> = {
  chief: "Chief of Police",
  assistantChief: "Assistant Chief of Police",
  command: "Command",
  supervision: "Supervisors",
  officers: "Officers",
};

const DEFAULT_POLICE_ROLE_IDS = [
  "1399256969445118002", // Chief of Police
  "1399432507333545994", // Assistant Chief of Police
  "1399255487807098961", // Lieutenant
  "1399245689527074846", // Sergeant
  "1399243655298023444", // Corporal
  "1399255196277673994", // Police Officer First Class
  "1399242348688441344", // Police Officer
];

const CHIEF_ROLE_IDS = new Set(
  parseRoleIds(
    process.env.DISCORD_POLICE_CHIEF_ROLE_IDS,
    "1399256969445118002",
  ),
);

const ASSISTANT_CHIEF_ROLE_IDS = new Set(
  parseRoleIds(
    process.env.DISCORD_POLICE_ASSISTANT_CHIEF_ROLE_IDS,
    "1399432507333545994",
  ),
);

const COMMAND_ROLE_IDS = new Set(
  parseRoleIds(
    process.env.DISCORD_POLICE_COMMAND_ROLE_IDS,
    "1399255487807098961",
  ),
);

const SUPERVISION_ROLE_IDS = new Set(
  parseRoleIds(
    process.env.DISCORD_POLICE_SUPERVISION_ROLE_IDS,
    "1399245689527074846",
  ),
);

const OFFICER_TIER_ROLE_IDS = new Set(
  parseRoleIds(
    process.env.DISCORD_POLICE_OFFICER_TIER_ROLE_IDS,
    "1399243655298023444,1399255196277673994,1399242348688441344",
  ),
);

const EXCLUDED_USER_IDS = new Set(
  (process.env.DISCORD_POLICE_EXCLUDED_USER_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean),
);

function getPoliceRoleIds() {
  const configured = process.env.DISCORD_POLICE_ROLE_IDS?.trim();
  if (configured) {
    return parseRoleIds(configured, configured);
  }

  return DEFAULT_POLICE_ROLE_IDS;
}

function getPoliceCategory(roleId: string): PoliceCategory | null {
  if (CHIEF_ROLE_IDS.has(roleId)) return "chief";
  if (ASSISTANT_CHIEF_ROLE_IDS.has(roleId)) return "assistantChief";
  if (COMMAND_ROLE_IDS.has(roleId)) return "command";
  if (SUPERVISION_ROLE_IDS.has(roleId)) return "supervision";
  if (OFFICER_TIER_ROLE_IDS.has(roleId)) return "officers";
  return null;
}

export async function fetchDiscordPoliceMembers(): Promise<DiscordPoliceMember[]> {
  noStore();

  const members = await fetchRosterMembers({
    roleIds: getPoliceRoleIds(),
    categoryResolver: getPoliceCategory,
    excludedUserIds: EXCLUDED_USER_IDS,
    defaultCategory: "officers",
    live: true,
  });

  return members as DiscordPoliceMember[];
}

export function groupPoliceMembers(
  members: DiscordPoliceMember[],
): GroupedPoliceMembers {
  return groupRosterMembers(
    members,
    POLICE_CATEGORY_ORDER,
  ) as GroupedPoliceMembers;
}

export async function fetchGroupedDiscordPoliceMembers(): Promise<GroupedPoliceMembers> {
  return groupPoliceMembers(await fetchDiscordPoliceMembers());
}
