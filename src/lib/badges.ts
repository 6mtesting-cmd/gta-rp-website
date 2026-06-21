import type { ProfileBadge } from "./profile-types";
import { roleLabel, type StaffRole } from "./roles";

// Discord server joins on or before this date (UTC) earn the Early Adopter badge.
export const EARLY_ADOPTER_LAST_DAY = "2026-05-31T23:59:59.999Z";

// Role badge shown on profiles when the user holds a staff tier (not plain Member).
export function accoladeRole(
  role: StaffRole | null | undefined,
): StaffRole | null {
  if (!role || role === "MEMBER") return null;
  return role;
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

  if (input.discordJoinedAt) {
    const joined = Date.parse(input.discordJoinedAt);
    const cutoff = Date.parse(EARLY_ADOPTER_LAST_DAY);
    if (!Number.isNaN(joined) && joined <= cutoff) {
      badges.push({ label: "Early Adopter", kind: "computed", color: null });
    }
  }

  return badges;
}
