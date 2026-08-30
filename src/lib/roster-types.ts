// Shared contract for the roster feature. Data layer/API produce these shapes;
// pages and components consume them. Single source of truth.

import type { RosterRankColorMap } from "./roster-role-colors";

export type RosterMemberStatus = "active" | "loa" | "inactive" | "suspended";

export const ROSTER_STATUSES: RosterMemberStatus[] = [
  "active",
  "loa",
  "inactive",
  "suspended",
];

export const ROSTER_STATUS_LABELS: Record<RosterMemberStatus, string> = {
  active: "Active",
  loa: "LOA",
  inactive: "Inactive",
  suspended: "Suspended",
};

export type Roster = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  sortOrder: number;
};

export type RosterSummary = Roster & {
  memberCount: number;
};

export type RosterMemberCard = {
  id: number;
  discordId: string;
  name: string; // live Discord nickname if in guild, else stored snapshot
  image: string | null; // live avatar if in guild, else stored snapshot
  roleColor: string | null; // roster-relevant Discord role color, if resolvable
  rank: string | null;
  callsign: string | null;
  badgeNumber: string | null;
  status: RosterMemberStatus;
  notes: string | null; // only populated for staff viewers
  hidden: boolean;
  sortOrder: number;
  isClassified?: boolean;
  accoladeLabels?: string[];
};

export type RosterViewerPermissions = {
  isAuthenticated: boolean;
  isAdmin: boolean;
  isWebmaster: boolean;
  canEdit: boolean;
  canAddRemove: boolean;
  canEditStaffFields: boolean;
  canViewHidden: boolean;
};

export type RosterPageData = {
  roster: Roster;
  members: RosterMemberCard[];
  rankOrder: string[];
  rankColorMap: RosterRankColorMap;
  permissions: RosterViewerPermissions;
};

// Editable per-member fields (staff). Only present keys are applied.
export type RosterMemberEdit = {
  rank?: string | null;
  callsign?: string | null;
  badgeNumber?: string | null;
  status?: RosterMemberStatus;
  notes?: string | null;
  hidden?: boolean;
  sortOrder?: number;
};
