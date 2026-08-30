import { getViewerContextFromCookies } from "./permissions";
import {
  getRosterEditAccess,
  toRosterEditorContext,
} from "./roster-auth";
import { maybeSyncAutoRoster } from "./roster-sync";
import { getRosterRankOrder } from "./roster-rank-groups";
import {
  fetchRosterRankColorMap,
  rosterMemberAccentColor,
} from "./roster-role-colors";
import { enrichRosterMembers } from "./classified-members";
import { attachPublicAccoladeLabels } from "./accolades-store";
import { getGuildDirectory } from "./guild-directory";
import { getProfileAvatarsByDiscordIds } from "./staff-users";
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

  await maybeSyncAutoRoster(roster);

  const viewer = await getViewerContextFromCookies();
  const editorCtx = viewer ? toRosterEditorContext(viewer) : null;
  const access = await getRosterEditAccess(slug, editorCtx);

  const permissions: RosterViewerPermissions = {
    isAuthenticated: !!viewer,
    isAdmin: !!viewer?.isAdmin,
    isWebmaster: !!viewer?.isWebmaster,
    canEdit: access.canEdit,
    canAddRemove: access.canAddRemove,
    canEditStaffFields: access.canEditStaffFields,
    canViewHidden: access.canViewHidden,
  };

  const rows = await getRosterMembers(roster.id);
  const [directory, rankOrder, rankColorMap, profileAvatars] = await Promise.all([
    getGuildDirectory(),
    getRosterRankOrder(slug),
    fetchRosterRankColorMap(slug),
    getProfileAvatarsByDiscordIds(rows.map((row) => row.discordId)),
  ]);

  const members: RosterMemberCard[] = [];
  for (const row of rows) {
    if (row.hidden && !permissions.canViewHidden) continue;

    const dir = directory.get(row.discordId);

    members.push({
      id: row.id,
      discordId: row.discordId,
      name: dir?.name ?? row.displayName,
      image: profileAvatars.get(row.discordId) ?? dir?.image ?? row.image,
      roleColor: rosterMemberAccentColor(slug, dir),
      rank: row.rank,
      callsign: row.callsign,
      badgeNumber: row.badgeNumber,
      status: row.status,
      notes: permissions.canViewHidden ? row.notes : null,
      hidden: row.hidden,
      sortOrder: row.sortOrder,
    });
  }

  const classifiedMembers = enrichRosterMembers(members, directory);
  const withAccolades = await attachPublicAccoladeLabels(classifiedMembers);

  return {
    roster,
    members: withAccolades,
    rankOrder,
    rankColorMap,
    permissions,
  };
}

export async function listEditableRosterSummaries(): Promise<RosterSummary[]> {
  const rosters = await listRosters();
  const viewer = await getViewerContextFromCookies();
  if (!viewer) return [];

  const editorCtx = toRosterEditorContext(viewer);
  const editable: RosterSummary[] = [];

  for (const roster of rosters) {
    const access = await getRosterEditAccess(roster.slug, editorCtx);
    if (access.canEdit) editable.push(roster);
  }

  return editable;
}
