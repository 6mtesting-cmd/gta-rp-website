import type { ProfileBadge } from "./profile-types";
import { roleLabel, type StaffRole } from "./roles";

// Accounts that joined the community before this cutoff earn the Early Adopter
// badge.
export const EARLY_ADOPTER_BEFORE = "2025-01-01T00:00:00Z";

// Badges are computed at render from the user's stored role (synced at login)
// plus computed milestones. Other Discord roles will feed more badges later.
export function computeBadges(input: {
  role: StaffRole | null;
  memberSince: string | null;
}): ProfileBadge[] {
  const badges: ProfileBadge[] = [];

  const label = roleLabel(input.role);
  if (label) {
    badges.push({ label, kind: "role", color: null });
  }

  if (input.memberSince) {
    const joined = Date.parse(input.memberSince);
    const cutoff = Date.parse(EARLY_ADOPTER_BEFORE);
    if (!Number.isNaN(joined) && joined < cutoff) {
      badges.push({ label: "Early Adopter", kind: "computed", color: null });
    }
  }

  return badges;
}
