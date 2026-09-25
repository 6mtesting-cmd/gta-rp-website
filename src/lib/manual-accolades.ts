import { hasRoleAtLeast, type StaffRole } from "./roles";

export type ManualAccoladeTier = "founder" | "staff" | "classified";

export type ManualAccoladeOption = {
  id: string;
  label: string;
  description: string;
  tier: ManualAccoladeTier;
  /** Kept in code as a reference only — not shown on profiles or in grant UI. */
  exampleOnly?: boolean;
  /** Only this Discord user may grant or remove the accolade. */
  restrictedToDiscordId?: string;
  /** Minimum staff tier required to grant or remove (e.g. Co Founder+). */
  restrictedToMinRole?: StaffRole;
  /** Shown redacted on public profiles (CIA-style). */
  redacted?: boolean;
};

/** Only this account may grant Founder / Co Founder accolades. */
export const FOUNDER_ACCOLADE_GRANTOR_DISCORD_ID = "285936007654932481";

export const CLASSIFIED_ACCOLADE_LABEL = "Classified";

const DEFAULT_CLASSIFIED_DISCORD_ROLE_ID = "1431185953934016582";

export function getClassifiedDiscordRoleId(): string {
  return (
    process.env.DISCORD_CLASSIFIED_ROLE_ID?.trim() ||
    DEFAULT_CLASSIFIED_DISCORD_ROLE_ID
  );
}

export function hasClassifiedDiscordRole(roleIds: string[] | undefined): boolean {
  if (!roleIds?.length) return false;
  return roleIds.includes(getClassifiedDiscordRoleId());
}

export const MANUAL_ACCOLADE_OPTIONS: ManualAccoladeOption[] = [
  {
    id: "founder",
    label: "Founder",
    description: "Built the community from the ground up",
    tier: "founder",
    exampleOnly: true,
    restrictedToDiscordId: FOUNDER_ACCOLADE_GRANTOR_DISCORD_ID,
  },
  {
    id: "co-founder",
    label: "Co Founder",
    description: "Helped establish and lead the server",
    tier: "founder",
    exampleOnly: true,
    restrictedToDiscordId: FOUNDER_ACCOLADE_GRANTOR_DISCORD_ID,
  },
  {
    id: "classified",
    label: CLASSIFIED_ACCOLADE_LABEL,
    description: "Compartmented designation — redacted on profile",
    tier: "classified",
    restrictedToMinRole: "CO_FOUNDER",
    redacted: true,
  },
  {
    id: "outstanding-roleplay",
    label: "Outstanding Roleplay",
    description: "Consistently exceptional in-character performance",
    tier: "staff",
  },
  {
    id: "scene-stealer",
    label: "Scene Stealer",
    description: "Elevates every scene they're part of",
    tier: "staff",
  },
  {
    id: "community-pillar",
    label: "Community Pillar",
    description: "A positive force others look up to",
    tier: "staff",
  },
  {
    id: "event-champion",
    label: "Event Champion",
    description: "Standout at server events and storylines",
    tier: "staff",
  },
  {
    id: "mentor",
    label: "Mentor",
    description: "Guides new members and helps them settle in",
    tier: "staff",
  },
  {
    id: "trusted-member",
    label: "Trusted Member",
    description: "Reliable, respectful, and community-minded",
    tier: "staff",
  },
  {
    id: "staff-pick",
    label: "Staff Pick",
    description: "Hand-picked recognition from the team",
    tier: "staff",
  },
  {
    id: "academy-graduate",
    label: "Academy Graduate",
    description: "Completed department academy or training",
    tier: "staff",
  },
  {
    id: "department-commendation",
    label: "Department Commendation",
    description: "Recognized by a department for outstanding service",
    tier: "staff",
  },
  {
    id: "first-responder",
    label: "First Responder",
    description: "Stood out on emergency and first-response scenes",
    tier: "staff",
  },
];

const STORED_ACCOLADE_LABEL_ALIASES: Record<string, string> = {
  "Co-Founder": "Co Founder",
};

export function normalizeStoredAccoladeLabel(label: string): string {
  return STORED_ACCOLADE_LABEL_ALIASES[label] ?? label;
}

const ALLOWED_LABELS = new Set(
  MANUAL_ACCOLADE_OPTIONS.map((option) => option.label),
);

export function getManualAccoladeOption(
  label: string,
): ManualAccoladeOption | undefined {
  const normalized = normalizeStoredAccoladeLabel(label);
  return MANUAL_ACCOLADE_OPTIONS.find((option) => option.label === normalized);
}

export function isAllowedManualAccoladeLabel(label: string): boolean {
  return ALLOWED_LABELS.has(label);
}

export function manualAccoladeDescription(label: string): string | null {
  return getManualAccoladeOption(label)?.description ?? null;
}

export function isFounderExclusiveAccolade(label: string): boolean {
  return Boolean(getManualAccoladeOption(label)?.restrictedToDiscordId);
}

export function isExampleOnlyAccolade(label: string): boolean {
  return Boolean(getManualAccoladeOption(label)?.exampleOnly);
}

export function isRedactedAccolade(label: string): boolean {
  return Boolean(getManualAccoladeOption(label)?.redacted);
}

export function isPublicDisplayAccoladeLabel(label: string): boolean {
  const normalized = normalizeStoredAccoladeLabel(label);
  return !isRedactedAccolade(normalized) && !isExampleOnlyAccolade(normalized);
}

function canGrantByRoleRestriction(
  option: ManualAccoladeOption,
  grantorRole: StaffRole | null,
  isWebmaster: boolean,
): boolean {
  if (!option.restrictedToMinRole) return true;
  if (isWebmaster) return true;
  return hasRoleAtLeast(grantorRole, option.restrictedToMinRole);
}

const FOUNDER_ACCOLADE_DISPLAY_ORDER: Record<string, number> = {
  Founder: 0,
  "Co Founder": 1,
  [CLASSIFIED_ACCOLADE_LABEL]: 2,
};

/** Founder team first, then tenure badges, then the rest in original order. */
export function sortAccoladesForDisplay<T extends { label: string }>(
  accolades: T[],
): T[] {
  const rankFor = (label: string) => {
    const normalized = normalizeStoredAccoladeLabel(label);
    if (normalized in FOUNDER_ACCOLADE_DISPLAY_ORDER) {
      return FOUNDER_ACCOLADE_DISPLAY_ORDER[normalized]!;
    }
    if (label === "Early Supporter") return 10;
    if (label === "Veteran") return 11;
    return Number.MAX_SAFE_INTEGER;
  };

  return accolades
    .map((accolade, index) => ({ accolade, index }))
    .sort((a, b) => {
      const aRank = rankFor(a.accolade.label);
      const bRank = rankFor(b.accolade.label);
      if (aRank !== bRank) return aRank - bRank;
      return a.index - b.index;
    })
    .map(({ accolade }) => accolade);
}

export function listGrantableManualAccolades(
  grantorDiscordId: string,
  grantorRole: StaffRole | null,
  isWebmaster: boolean,
): ManualAccoladeOption[] {
  return MANUAL_ACCOLADE_OPTIONS.filter((option) => {
    if (option.exampleOnly) return false;
    if (option.restrictedToDiscordId) {
      return grantorDiscordId === option.restrictedToDiscordId;
    }
    if (option.restrictedToMinRole) {
      return canGrantByRoleRestriction(option, grantorRole, isWebmaster);
    }
    return true;
  });
}

export function canGrantManualAccoladeLabel(
  label: string,
  grantorDiscordId: string,
  grantorRole: StaffRole | null,
  isWebmaster: boolean,
): boolean {
  const option = getManualAccoladeOption(label);
  if (!option) return false;
  if (option.exampleOnly) return false;
  if (option.restrictedToDiscordId) {
    return grantorDiscordId === option.restrictedToDiscordId;
  }
  if (option.restrictedToMinRole) {
    return canGrantByRoleRestriction(option, grantorRole, isWebmaster);
  }
  return true;
}

export function canRemoveManualAccoladeLabel(
  label: string,
  removerDiscordId: string,
  removerRole: StaffRole | null,
  isWebmaster: boolean,
): boolean {
  return canGrantManualAccoladeLabel(
    label,
    removerDiscordId,
    removerRole,
    isWebmaster,
  );
}
