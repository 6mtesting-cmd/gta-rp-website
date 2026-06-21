import { isFounderExclusiveAccolade } from "@/lib/manual-accolades";
import type { ProfileBadge } from "@/lib/profile-types";
import { isLeadershipRole, type StaffRole } from "@/lib/roles";

export type LeadershipLabel = "Founder" | "Co-Founder";

const LEADERSHIP_ORDER: LeadershipLabel[] = ["Founder", "Co-Founder"];

export function resolveProfileLeadershipLabels(
  staffRole: StaffRole | null,
  badges: ProfileBadge[],
): LeadershipLabel[] {
  const seen = new Set<LeadershipLabel>();

  if (staffRole === "FOUNDER") seen.add("Founder");
  if (staffRole === "CO_FOUNDER") seen.add("Co-Founder");

  for (const badge of badges) {
    if (badge.kind !== "manual" || !isFounderExclusiveAccolade(badge.label)) {
      continue;
    }
    if (badge.label === "Founder" || badge.label === "Co-Founder") {
      seen.add(badge.label);
    }
  }

  return LEADERSHIP_ORDER.filter((label) => seen.has(label));
}

export function hasLeadershipStatus(
  staffRole: StaffRole | null,
  badges: ProfileBadge[],
): boolean {
  return (
    isLeadershipRole(staffRole) ||
    resolveProfileLeadershipLabels(staffRole, badges).length > 0
  );
}
