import type { ProfileBadge } from "./profile-types";
import { roleLabel, type StaffRole } from "./roles";

// Discord server joins on or before this date (UTC) earn Early Supporter.
export const EARLY_SUPPORTER_LAST_DAY = "2026-05-31T23:59:59.999Z";
export const VETERAN_TENURE_MONTHS = 6;

// Role badge shown on profiles when the user holds a staff tier (not plain Member).
export function accoladeRole(
  role: StaffRole | null | undefined,
): StaffRole | null {
  if (!role || role === "MEMBER") return null;
  return role;
}

export function qualifiesAsEarlySupporter(
  discordJoinedAt: string | null,
): boolean {
  if (!discordJoinedAt) return false;
  const joined = Date.parse(discordJoinedAt);
  const cutoff = Date.parse(EARLY_SUPPORTER_LAST_DAY);
  return !Number.isNaN(joined) && !Number.isNaN(cutoff) && joined <= cutoff;
}

export function qualifiesAsVeteran(
  discordJoinedAt: string | null,
  now = Date.now(),
): boolean {
  if (!discordJoinedAt) return false;
  const joined = Date.parse(discordJoinedAt);
  if (Number.isNaN(joined)) return false;

  const cutoff = new Date(now);
  cutoff.setMonth(cutoff.getMonth() - VETERAN_TENURE_MONTHS);
  return joined <= cutoff.getTime();
}

// Badges prefer live Discord data when the profile loader supplies it; stored
// values are the fallback when Discord is unavailable.
export function computeBadges(input: {
  role: StaffRole | null;
  discordJoinedAt: string | null;
}): ProfileBadge[] {
  const badges: ProfileBadge[] = [];

  const role = accoladeRole(input.role);
  const label = roleLabel(role);
  if (label && role) {
    badges.push({ label, kind: "role", color: null, role });
  }

  if (qualifiesAsEarlySupporter(input.discordJoinedAt)) {
    badges.push({ label: "Early Supporter", kind: "computed", color: null });
  }

  if (qualifiesAsVeteran(input.discordJoinedAt)) {
    badges.push({ label: "Veteran", kind: "computed", color: null });
  }

  return badges;
}
