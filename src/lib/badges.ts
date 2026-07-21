import type { ProfileBadge } from "./profile-types";
import { roleLabel, type StaffRole } from "./roles";

// Discord server joins on or before this date (UTC) earn Early Supporter.
export const EARLY_SUPPORTER_LAST_DAY = "2026-05-31T23:59:59.999Z";
export const VETERAN_TENURE_MONTHS = 6;

// Role badge shown on profiles when the user holds a staff tier (not plain Member).
const PROFILE_HIDDEN_STAFF_ROLES = new Set<StaffRole>(["FOUNDER", "CO_FOUNDER"]);

export function accoladeRole(
  role: StaffRole | null | undefined,
): StaffRole | null {
  if (!role || role === "MEMBER") return null;
  if (PROFILE_HIDDEN_STAFF_ROLES.has(role)) return null;
  return role;
}

export function veteranEligibilityThreshold(
  now = new Date(),
): Date {
  const threshold = new Date(now);
  threshold.setUTCMonth(threshold.getUTCMonth() - VETERAN_TENURE_MONTHS);
  return threshold;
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
  now = new Date(),
): boolean {
  if (!discordJoinedAt) return false;
  const joined = Date.parse(discordJoinedAt);
  if (Number.isNaN(joined)) return false;

  return joined <= veteranEligibilityThreshold(now).getTime();
}

// Prefer live Discord join date, but never discard a stored date when live is missing.
export function resolveDiscordJoinDate(
  liveJoinedAt: string | null | undefined,
  storedJoinedAt: string | null | undefined,
): string | null {
  return liveJoinedAt ?? storedJoinedAt ?? null;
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
