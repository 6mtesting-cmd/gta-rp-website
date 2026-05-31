import { getViewerContextFromCookies } from "./permissions";
import { getGuildDirectory } from "./guild-directory";
import {
  listRosters,
  getRosterBySlug,
  getRosterMembers,
} from "./rosters-store";
import type {
  RosterSummary,
  RosterPageData,
  RosterMemberCard,
  RosterViewerPermissions,
} from "./roster-types";

export async function listRosterSummaries(): Promise<RosterSummary[]> {
  return listRosters();
}

export async function loadRoster(slug: string): Promise<RosterPageData | null> {
  const roster = await getRosterBySlug(slug);
  if (!roster) return null;

  const viewer = await getViewerContextFromCookies();
  // Roster editing (the Edit button, hidden members, notes) is gated on the
  // rosters.manage scope, matching the member-edit API gate.
  const canManage = !!viewer && viewer.scopes.includes("rosters.manage");
  const permissions: RosterViewerPermissions = {
    isAuthenticated: !!viewer,
    isAdmin: !!viewer?.isAdmin,
    isWebmaster: !!viewer?.isWebmaster,
    isStaff: canManage,
  };

  const [rows, directory] = await Promise.all([
    getRosterMembers(roster.id),
    getGuildDirectory(),
  ]);

  const members: RosterMemberCard[] = [];
  for (const row of rows) {
    // Staff see hidden members; everyone else has them filtered out.
    if (row.hidden && !permissions.isStaff) continue;

    const dir = directory.get(row.discordId);

    members.push({
      id: row.id,
      discordId: row.discordId,
      name: dir?.name ?? row.displayName,
      image: dir?.image ?? row.image,
      roleColor: dir?.roleColor ?? null,
      rank: row.rank,
      callsign: row.callsign,
      badgeNumber: row.badgeNumber,
      status: row.status,
      notes: permissions.isStaff ? row.notes : null,
      hidden: row.hidden,
      sortOrder: row.sortOrder,
    });
  }

  return { roster, members, permissions };
}
