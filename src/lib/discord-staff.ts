import {
  fetchRosterMembers,
  groupRosterMembers,
  parseRoleIds,
  type RosterMember,
} from "@/lib/discord-roster";
import { getDiscordRoles, ROLE_HIERARCHY } from "@/lib/roles";

export type StaffCategory = "leadership" | "management" | "developer" | "staff";

export type DiscordStaffMember = RosterMember & { category: StaffCategory };

export type GroupedStaffMembers = Record<StaffCategory, DiscordStaffMember[]>;

const DEFAULT_STAFF_ROLE_IDS = [
  "1399255537044029470", // Founder
  "1468060196394762453", // Co-Founder
  "1399256231453130824", // Director of Development
  "1520248150827471020", // Development Manager
  "1510239155270062101", // Community Director
  "1523485134014120099", // Sr. Management
  "1399255611182551221", // Management
  "1543522503366807562", // Senior Admin
  "1399255940326363146", // Admin
  "1399492046091452487", // Mod
  "1436450316081168474", // Oversight
];

const LEADERSHIP_ROLE_IDS = new Set(
  parseRoleIds(
    process.env.DISCORD_LEADERSHIP_ROLE_IDS,
    "1399255537044029470,1468060196394762453",
  ),
);

const MANAGEMENT_ROLE_IDS = new Set(
  parseRoleIds(
    process.env.DISCORD_MANAGEMENT_ROLE_IDS,
    "1510239155270062101,1523485134014120099,1399255611182551221",
  ),
);

const DEVELOPER_ROLE_IDS = new Set(
  parseRoleIds(
    process.env.DISCORD_DEVELOPER_ROLE_IDS,
    "1399256231453130824,1520248150827471020",
  ),
);

const STAFF_TIER_ROLE_IDS = new Set(
  parseRoleIds(
    process.env.DISCORD_STAFF_TIER_ROLE_IDS,
    "1543522503366807562,1399255940326363146,1399492046091452487",
  ),
);

const EXCLUDED_USER_IDS = new Set(
  (process.env.DISCORD_STAFF_EXCLUDED_USER_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean),
);

function getStaffCategory(roleId: string): StaffCategory | null {
  if (LEADERSHIP_ROLE_IDS.has(roleId)) return "leadership";
  if (DEVELOPER_ROLE_IDS.has(roleId)) return "developer";
  if (MANAGEMENT_ROLE_IDS.has(roleId)) return "management";
  if (STAFF_TIER_ROLE_IDS.has(roleId)) return "staff";
  return null;
}

function staffHierarchyIndex(roleId: string): number {
  const discordRoles = getDiscordRoles();
  for (const role of ROLE_HIERARCHY) {
    if (discordRoles[role] === roleId) {
      return ROLE_HIERARCHY.indexOf(role);
    }
  }

  return ROLE_HIERARCHY.length;
}

function sortStaffRoleIdsByHierarchy(roleIds: string[]): string[] {
  return [...new Set(roleIds)].sort(
    (a, b) => staffHierarchyIndex(a) - staffHierarchyIndex(b),
  );
}

export function getStaffRoleIds() {
  const configured = process.env.DISCORD_STAFF_ROLE_IDS?.trim();
  const configuredIds = configured
    ? parseRoleIds(configured, configured)
    : DEFAULT_STAFF_ROLE_IDS;
  const merged = [...new Set([...configuredIds, ...DEFAULT_STAFF_ROLE_IDS])];

  return sortStaffRoleIdsByHierarchy(merged);
}

export async function fetchDiscordStaffMembers(): Promise<DiscordStaffMember[]> {
  const members = await fetchRosterMembers({
    roleIds: getStaffRoleIds(),
    categoryResolver: getStaffCategory,
    excludedUserIds: EXCLUDED_USER_IDS,
    defaultCategory: "staff",
  });

  return members as DiscordStaffMember[];
}

export function groupStaffMembers(
  members: DiscordStaffMember[],
): GroupedStaffMembers {
  return groupRosterMembers(members, [
    "leadership",
    "developer",
    "management",
    "staff",
  ] as const) as GroupedStaffMembers;
}

export async function fetchGroupedDiscordStaffMembers(): Promise<GroupedStaffMembers> {
  return groupStaffMembers(await fetchDiscordStaffMembers());
}
