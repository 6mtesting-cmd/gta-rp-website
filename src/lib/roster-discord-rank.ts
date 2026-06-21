import { getPoliceRoleIds } from "@/lib/discord-police";
import { resolveTopRoleNameForMember } from "@/lib/discord-roster";
import { getStaffRoleIds } from "@/lib/discord-staff";

export function getRosterDiscordRoleIds(slug: string): string[] | null {
  if (slug === "staff") return getStaffRoleIds();
  if (slug === "police") return getPoliceRoleIds();
  return null;
}

export async function resolveRosterRankFromDiscordRoles(
  rosterSlug: string,
  memberRoleIds: string[],
): Promise<string | null> {
  const allowedRoleIds = getRosterDiscordRoleIds(rosterSlug);
  if (!allowedRoleIds) return null;

  return resolveTopRoleNameForMember(memberRoleIds, allowedRoleIds);
}
