import type { ProfileBadge } from "./profile-types";
import { roleLabel, type StaffRole } from "./roles";

// Discord server joins on or before this date (UTC) earn the Early Adopter badge.
export const EARLY_ADOPTER_LAST_DAY = "2026-05-31T23:59:59.999Z";

// Badges are computed at render from the user's stored role (synced at login)
// plus computed milestones. Other Discord roles will feed more badges later.
export function computeBadges(input: {
  role: StaffRole | null;
  discordJoinedAt: string | null;
}): ProfileBadge[] {
  const badges: ProfileBadge[] = [];

  const label = roleLabel(input.role);
  if (label) {
    badges.push({ label, kind: "role", color: null });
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
