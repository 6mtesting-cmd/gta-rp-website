export type ManualAccoladeTier = "founder" | "staff";

export type ManualAccoladeOption = {
  id: string;
  label: string;
  description: string;
  tier: ManualAccoladeTier;
  /** Only this Discord user may grant or remove the accolade. */
  restrictedToDiscordId?: string;
};

/** Only this account may grant Founder / Co-Founder accolades. */
export const FOUNDER_ACCOLADE_GRANTOR_DISCORD_ID = "285936007654932481";

export const MANUAL_ACCOLADE_OPTIONS: ManualAccoladeOption[] = [
  {
    id: "founder",
    label: "Founder",
    description: "Built the community from the ground up",
    tier: "founder",
    restrictedToDiscordId: FOUNDER_ACCOLADE_GRANTOR_DISCORD_ID,
  },
  {
    id: "co-founder",
    label: "Co-Founder",
    description: "Helped establish and lead the server",
    tier: "founder",
    restrictedToDiscordId: FOUNDER_ACCOLADE_GRANTOR_DISCORD_ID,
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
];

const ALLOWED_LABELS = new Set(
  MANUAL_ACCOLADE_OPTIONS.map((option) => option.label),
);

export function getManualAccoladeOption(
  label: string,
): ManualAccoladeOption | undefined {
  return MANUAL_ACCOLADE_OPTIONS.find((option) => option.label === label);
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

const FOUNDER_ACCOLADE_DISPLAY_ORDER: Record<string, number> = {
  Founder: 0,
  "Co-Founder": 1,
};

/** Founder team first, then tenure badges, then the rest in original order. */
export function sortAccoladesForDisplay<T extends { label: string }>(
  accolades: T[],
): T[] {
  const rankFor = (label: string) => {
    if (label in FOUNDER_ACCOLADE_DISPLAY_ORDER) {
      return FOUNDER_ACCOLADE_DISPLAY_ORDER[label]!;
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
): ManualAccoladeOption[] {
  return MANUAL_ACCOLADE_OPTIONS.filter((option) => {
    if (option.restrictedToDiscordId) {
      return grantorDiscordId === option.restrictedToDiscordId;
    }
    return true;
  });
}

export function canGrantManualAccoladeLabel(
  label: string,
  grantorDiscordId: string,
): boolean {
  const option = getManualAccoladeOption(label);
  if (!option) return false;
  if (option.restrictedToDiscordId) {
    return grantorDiscordId === option.restrictedToDiscordId;
  }
  return true;
}

export function canRemoveManualAccoladeLabel(
  label: string,
  removerDiscordId: string,
): boolean {
  return canGrantManualAccoladeLabel(label, removerDiscordId);
}
