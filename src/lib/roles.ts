// Staff role tiers. `role` on a user is the single highest tier they hold in
// Discord, synced at login (not live). Other Discord roles exist but are not
// part of this list yet. Webmaster is NOT here — it's a DB-only flag.

export type StaffRole =
  | "member"
  | "moderator"
  | "admin"
  | "management"
  | "community_director"
  | "co_founder"
  | "founder";

type RoleTier = { key: StaffRole; id: string; label: string; rank: number };

// rank: higher = more senior. Discord role IDs per the configured server.
export const ROLE_TIERS: RoleTier[] = [
  { key: "member", id: "1399765779733286942", label: "Member", rank: 1 },
  { key: "moderator", id: "1399492046091452487", label: "Moderator", rank: 2 },
  { key: "admin", id: "1399255940326363146", label: "Admin", rank: 3 },
  { key: "management", id: "1399255611182551221", label: "Management", rank: 4 },
  {
    key: "community_director",
    id: "1510239155270062101",
    label: "Community Director",
    rank: 5,
  },
  { key: "co_founder", id: "1468060196394762453", label: "Co Founder", rank: 6 },
  { key: "founder", id: "1399255537044029470", label: "Founder", rank: 7 },
];

const BY_ID = new Map(ROLE_TIERS.map((tier) => [tier.id, tier]));
const BY_KEY = new Map(ROLE_TIERS.map((tier) => [tier.key, tier]));

// Permission thresholds (by rank): Staff = Moderator+, Admin = Admin+.
export const STAFF_MIN_RANK = 2;
export const ADMIN_MIN_RANK = 3;

export function isStaffRole(value: string | null): value is StaffRole {
  return value !== null && BY_KEY.has(value as StaffRole);
}

// Highest matching staff tier among a set of Discord role IDs, or null.
export function deriveRoleFromIds(roleIds: string[]): StaffRole | null {
  let best: RoleTier | null = null;
  for (const id of roleIds) {
    const tier = BY_ID.get(id);
    if (tier && (!best || tier.rank > best.rank)) best = tier;
  }
  return best?.key ?? null;
}

export function roleRank(role: string | null): number {
  return isStaffRole(role) ? (BY_KEY.get(role)?.rank ?? 0) : 0;
}

export function roleLabel(role: string | null): string | null {
  return isStaffRole(role) ? (BY_KEY.get(role)?.label ?? null) : null;
}
