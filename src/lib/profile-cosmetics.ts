import {
  isFounderExclusiveAccolade,
  isRedactedAccolade,
} from "./manual-accolades";
import {
  qualifiesAsEarlySupporter,
  qualifiesAsVeteran,
  resolveDiscordJoinDate,
} from "./badges";
import type { ProfileBadge, ProfileRank } from "./profile-types";
import { hasRoleAtLeast, type StaffRole } from "./roles";

export type ProfileFrameId =
  | "none"
  | "rank-ring"
  | "staff-elite"
  | "leo-badge"
  | "og-wreath"
  | "veteran-honor"
  | "supporter"
  | "founder-gold"
  | "recognized";

export type ProfileThemeId =
  | "classic"
  | "aurora"
  | "neon-night"
  | "golden-hour"
  | "royal";

export type ProfileFrameDef = {
  id: ProfileFrameId;
  label: string;
  description: string;
};

export type ProfileThemeDef = {
  id: ProfileThemeId;
  label: string;
  description: string;
};

export type ProfileCosmeticContext = {
  role: StaffRole | null;
  badges: ProfileBadge[];
  staffRank: ProfileRank | null;
  leoRank: ProfileRank | null;
  dojRank: ProfileRank | null;
  ogRank: ProfileRank | null;
  discordJoinedAt: string | null;
  rosterSlugs: string[];
};

export type ProfileShowcaseRoster = {
  slug: string;
  name: string;
  rank: string | null;
};

export type ProfileShowcaseData = {
  accoladeCount: number;
  highlightAccolades: string[];
  rosters: ProfileShowcaseRoster[];
  applicationCount: number | null;
  showCourtLink: boolean;
};

const FRAMES: ProfileFrameDef[] = [
  {
    id: "none",
    label: "None",
    description: "Clean avatar with no extra frame.",
  },
  {
    id: "rank-ring",
    label: "Rank Ring",
    description: "Shimmering ring in your highest rank color.",
  },
  {
    id: "staff-elite",
    label: "Staff Elite",
    description: "Violet command frame for staff roster members.",
  },
  {
    id: "leo-badge",
    label: "LEO Badge",
    description: "Sky-blue shield frame for law enforcement.",
  },
  {
    id: "og-wreath",
    label: "OG Wreath",
    description: "Emerald laurel for OG members.",
  },
  {
    id: "veteran-honor",
    label: "Veteran Honor",
    description: "Emerald service frame for long-time members.",
  },
  {
    id: "supporter",
    label: "Early Supporter",
    description: "Launch-window recognition frame.",
  },
  {
    id: "founder-gold",
    label: "Founder Gold",
    description: "Animated gold frame for founders.",
  },
  {
    id: "recognized",
    label: "Recognized",
    description: "Cyan frame for staff-granted accolades.",
  },
];

const THEMES: ProfileThemeDef[] = [
  {
    id: "classic",
    label: "Classic",
    description: "Standard profile look.",
  },
  {
    id: "aurora",
    label: "Aurora",
    description: "Soft animated violet and fuchsia banner glow.",
  },
  {
    id: "neon-night",
    label: "Neon Night",
    description: "Electric edge glow for staff and LEO.",
  },
  {
    id: "golden-hour",
    label: "Golden Hour",
    description: "Warm embers for veterans and early supporters.",
  },
  {
    id: "royal",
    label: "Royal",
    description: "Regal starfield for leadership.",
  },
];

function badgeLabels(badges: ProfileBadge[]): string[] {
  return badges
    .filter((badge) => badge.kind !== "classified" && !isRedactedAccolade(badge.label))
    .map((badge) => badge.label);
}

function hasManualAccolade(badges: ProfileBadge[]): boolean {
  return badges.some(
    (badge) =>
      badge.kind === "manual" &&
      !isRedactedAccolade(badge.label) &&
      badge.label !== "Classified",
  );
}

function hasFounderAccolade(badges: ProfileBadge[]): boolean {
  return badges.some(
    (badge) => badge.kind === "manual" && isFounderExclusiveAccolade(badge.label),
  );
}

function hasRankColor(ctx: ProfileCosmeticContext): boolean {
  return Boolean(
    ctx.staffRank?.color ||
      ctx.leoRank?.color ||
      ctx.dojRank?.color ||
      ctx.ogRank?.color,
  );
}

export function isFrameUnlocked(
  frameId: ProfileFrameId,
  ctx: ProfileCosmeticContext,
): boolean {
  const labels = badgeLabels(ctx.badges);
  const joinedAt = resolveDiscordJoinDate(ctx.discordJoinedAt, ctx.discordJoinedAt);

  switch (frameId) {
    case "none":
      return true;
    case "rank-ring":
      return hasRankColor(ctx);
    case "staff-elite":
      return Boolean(ctx.staffRank) || ctx.rosterSlugs.includes("staff");
    case "leo-badge":
      return Boolean(ctx.leoRank) || ctx.rosterSlugs.includes("police");
    case "og-wreath":
      return Boolean(ctx.ogRank);
    case "veteran-honor":
      return labels.includes("Veteran") || qualifiesAsVeteran(joinedAt);
    case "supporter":
      return (
        labels.includes("Early Supporter") || qualifiesAsEarlySupporter(joinedAt)
      );
    case "founder-gold":
      return hasFounderAccolade(ctx.badges);
    case "recognized":
      return hasManualAccolade(ctx.badges);
    default:
      return false;
  }
}

export function isThemeUnlocked(
  themeId: ProfileThemeId,
  ctx: ProfileCosmeticContext,
): boolean {
  const labels = badgeLabels(ctx.badges);
  const joinedAt = resolveDiscordJoinDate(ctx.discordJoinedAt, ctx.discordJoinedAt);

  switch (themeId) {
    case "classic":
    case "aurora":
      return true;
    case "neon-night":
      return (
        Boolean(ctx.staffRank || ctx.leoRank) ||
        ctx.rosterSlugs.includes("staff") ||
        ctx.rosterSlugs.includes("police")
      );
    case "golden-hour":
      return (
        labels.includes("Veteran") ||
        labels.includes("Early Supporter") ||
        qualifiesAsVeteran(joinedAt) ||
        qualifiesAsEarlySupporter(joinedAt)
      );
    case "royal":
      return (
        hasFounderAccolade(ctx.badges) ||
        hasRoleAtLeast(ctx.role, "MANAGEMENT")
      );
    default:
      return false;
  }
}

export function getUnlockedFrames(
  ctx: ProfileCosmeticContext,
): ProfileFrameDef[] {
  return FRAMES.filter((frame) => isFrameUnlocked(frame.id, ctx));
}

export function getUnlockedThemes(
  ctx: ProfileCosmeticContext,
): ProfileThemeDef[] {
  return THEMES.filter((theme) => isThemeUnlocked(theme.id, ctx));
}

export function resolveEquippedFrame(
  equippedId: string | null | undefined,
  ctx: ProfileCosmeticContext,
): ProfileFrameDef {
  const fallback = getUnlockedFrames(ctx)[0] ?? FRAMES[0];
  if (!equippedId) return fallback;

  const frame = FRAMES.find((item) => item.id === equippedId);
  if (!frame || !isFrameUnlocked(frame.id, ctx)) {
    return fallback;
  }

  return frame;
}

export function resolveEquippedTheme(
  equippedId: string | null | undefined,
  ctx: ProfileCosmeticContext,
): ProfileThemeDef {
  const fallback = getUnlockedThemes(ctx)[0] ?? THEMES[0];
  if (!equippedId) return fallback;

  const theme = THEMES.find((item) => item.id === equippedId);
  if (!theme || !isThemeUnlocked(theme.id, ctx)) {
    return fallback;
  }

  return theme;
}

export function isValidProfileFrameId(value: string): value is ProfileFrameId {
  return FRAMES.some((frame) => frame.id === value);
}

export function isValidProfileThemeId(value: string): value is ProfileThemeId {
  return THEMES.some((theme) => theme.id === value);
}

export function buildProfileShowcase(input: {
  badges: ProfileBadge[];
  rosters: ProfileShowcaseRoster[];
  applicationCount: number | null;
  showCourtLink: boolean;
}): ProfileShowcaseData {
  const visibleBadges = input.badges.filter(
    (badge) => badge.kind !== "classified" && !isRedactedAccolade(badge.label),
  );

  return {
    accoladeCount: visibleBadges.length,
    highlightAccolades: visibleBadges.slice(0, 4).map((badge) => badge.label),
    rosters: input.rosters,
    applicationCount: input.applicationCount,
    showCourtLink: input.showCourtLink,
  };
}

export function validateCosmeticPatch(
  patch: {
    profileFrameId?: string | null;
    profileThemeId?: string | null;
  },
  ctx: ProfileCosmeticContext,
): string | null {
  if (
    patch.profileFrameId &&
    !isFrameUnlocked(patch.profileFrameId as ProfileFrameId, ctx)
  ) {
    return "That profile frame is locked.";
  }

  if (
    patch.profileThemeId &&
    !isThemeUnlocked(patch.profileThemeId as ProfileThemeId, ctx)
  ) {
    return "That profile theme is locked.";
  }

  return null;
}
