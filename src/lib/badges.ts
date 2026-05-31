import type { ProfileBadge } from "./profile-types";

// Known Discord role IDs -> badge presentation. IDs/labels mirror the staff
// roster definitions in discord-staff.ts. `color` is null here (no live role
// colors at this layer); the frontend styles role badges neutrally.
export const ROLE_BADGES: Record<string, { label: string; color: string | null }> = {
  "1399255537044029470": { label: "Founder", color: null },
  "1468060196394762453": { label: "Co-Founder", color: null },
  "1510239155270062101": { label: "Community Director", color: null },
  "1399255611182551221": { label: "Management", color: null },
  "1399255940326363146": { label: "Admin", color: null },
  "1399492046091452487": { label: "Mod", color: null },
  "1399256231453130824": { label: "Lead Developer", color: null },
  "1436450316081168474": { label: "Oversight", color: null },
};

// Accounts that joined the community before this cutoff earn the Early Adopter
// badge.
export const EARLY_ADOPTER_BEFORE = "2025-01-01T00:00:00Z";

export function computeBadges(input: {
  roleIds: string[];
  memberSince: string | null;
}): ProfileBadge[] {
  const badges: ProfileBadge[] = [];
  const seen = new Set<string>();

  for (const roleId of input.roleIds) {
    const role = ROLE_BADGES[roleId];
    if (!role || seen.has(role.label)) continue;
    seen.add(role.label);
    badges.push({ label: role.label, kind: "role", color: role.color });
  }

  if (input.memberSince) {
    const joined = Date.parse(input.memberSince);
    const cutoff = Date.parse(EARLY_ADOPTER_BEFORE);
    if (
      !Number.isNaN(joined) &&
      joined < cutoff &&
      !seen.has("Early Adopter")
    ) {
      seen.add("Early Adopter");
      badges.push({ label: "Early Adopter", kind: "computed", color: null });
    }
  }

  return badges;
}
