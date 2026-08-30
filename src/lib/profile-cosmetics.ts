import {
  isFounderExclusiveAccolade,
  isRedactedAccolade,
} from "./manual-accolades";
import {
  qualifiesAsEarlySupporter,
  qualifiesAsVeteran,
  resolveDiscordJoinDate,
} from "./badges";
import type { EditableProfile, ProfileBadge, ProfileRank } from "./profile-types";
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
  | "recognized"
  | "doj-seal"
  | "command-star"
  | "classified-stamp";

export type ProfileThemeId =
  | "classic"
  | "aurora"
  | "neon-night"
  | "golden-hour"
  | "royal"
  | "doj-chamber"
  | "ember-patrol"
  | "midnight-classified";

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
  electedOfficial: ProfileRank | null;
  ogRank: ProfileRank | null;
  discordJoinedAt: string | null;
  rosterSlugs: string[];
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
  {
    id: "doj-seal",
    label: "DOJ Seal",
    description: "Formal seal for judges and elected officials.",
  },
  {
    id: "command-star",
    label: "Command Star",
    description: "Red command frame for management and department leadership.",
  },
  {
    id: "classified-stamp",
    label: "Classified Stamp",
    description: "Restricted stamp for classified members.",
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
  {
    id: "doj-chamber",
    label: "DOJ Chamber",
    description: "Marble tones for justice and elected roles.",
  },
  {
    id: "ember-patrol",
    label: "Ember Patrol",
    description: "Warm patrol glow for law enforcement.",
  },
  {
    id: "midnight-classified",
    label: "Midnight Classified",
    description: "Dark redacted styling for classified members.",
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

function hasClassifiedBadge(badges: ProfileBadge[]): boolean {
  return badges.some((badge) => badge.kind === "classified");
}

function hasRankColor(ctx: ProfileCosmeticContext): boolean {
  return Boolean(
    ctx.staffRank?.color ||
      ctx.leoRank?.color ||
      ctx.dojRank?.color ||
      ctx.electedOfficial?.color ||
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
    case "doj-seal":
      return Boolean(ctx.dojRank || ctx.electedOfficial);
    case "command-star":
      return hasRoleAtLeast(ctx.role, "MANAGEMENT");
    case "classified-stamp":
      return hasClassifiedBadge(ctx.badges);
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
    case "doj-chamber":
      return Boolean(ctx.dojRank || ctx.electedOfficial);
    case "ember-patrol":
      return Boolean(ctx.leoRank) || ctx.rosterSlugs.includes("police");
    case "midnight-classified":
      return hasClassifiedBadge(ctx.badges);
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

export function getAllFrames(): ProfileFrameDef[] {
  return FRAMES;
}

export function getAllThemes(): ProfileThemeDef[] {
  return THEMES;
}

export function frameUnlockHint(frameId: ProfileFrameId): string {
  switch (frameId) {
    case "none":
      return "Available to everyone.";
    case "rank-ring":
      return "Earn any colored staff, LEO, DOJ, elected, or OG rank.";
    case "staff-elite":
      return "Join the staff roster or hold a staff rank.";
    case "leo-badge":
      return "Join the police roster or hold a LEO rank.";
    case "og-wreath":
      return "Earn the OG Discord rank.";
    case "veteran-honor":
      return "Stay in Discord for 6+ months.";
    case "supporter":
      return "Join during the early supporter window.";
    case "founder-gold":
      return "Receive a Founder or Co Founder accolade.";
    case "recognized":
      return "Receive a staff-granted accolade.";
    case "doj-seal":
      return "Hold a DOJ or elected official rank.";
    case "command-star":
      return "Reach Management or higher.";
    case "classified-stamp":
      return "Hold classified designation.";
    default:
      return "This frame is locked.";
  }
}

export function themeUnlockHint(themeId: ProfileThemeId): string {
  switch (themeId) {
    case "classic":
    case "aurora":
      return "Available to everyone.";
    case "neon-night":
      return "Hold a staff or LEO rank, or join those rosters.";
    case "golden-hour":
      return "Earn Veteran or Early Supporter.";
    case "royal":
      return "Receive a Founder accolade or reach Management.";
    case "doj-chamber":
      return "Hold a DOJ or elected official rank.";
    case "ember-patrol":
      return "Join the police roster or hold a LEO rank.";
    case "midnight-classified":
      return "Hold classified designation.";
    default:
      return "This theme is locked.";
  }
}

export function resolveEquippedFrame(
  equippedId: string | null | undefined,
  ctx: ProfileCosmeticContext,
): ProfileFrameDef {
  const fallback = getUnlockedFrames(ctx)[0] ?? FRAMES[0];
  const storedId = equippedId?.trim();
  if (!storedId) return fallback;

  const frame = FRAMES.find((item) => item.id === storedId);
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
  const storedId = equippedId?.trim();
  if (!storedId) return fallback;

  const theme = THEMES.find((item) => item.id === storedId);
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

export function validateCosmeticPatch(
  patch: {
    profileFrameId?: string | null;
    profileThemeId?: string | null;
  },
  ctx: ProfileCosmeticContext,
): string | null {
  if (
    "profileFrameId" in patch &&
    patch.profileFrameId != null &&
    !isFrameUnlocked(patch.profileFrameId as ProfileFrameId, ctx)
  ) {
    return "That profile frame is locked.";
  }

  if (
    "profileThemeId" in patch &&
    patch.profileThemeId != null &&
    !isThemeUnlocked(patch.profileThemeId as ProfileThemeId, ctx)
  ) {
    return "That profile theme is locked.";
  }

  return null;
}

export function buildProfileCosmeticPatch(
  selectedFrameId: ProfileFrameId,
  selectedThemeId: ProfileThemeId,
  storedFrameId: ProfileFrameId | null,
  storedThemeId: ProfileThemeId | null,
): Pick<EditableProfile, "profileFrameId" | "profileThemeId"> {
  const patch: Pick<EditableProfile, "profileFrameId" | "profileThemeId"> = {};

  if (selectedFrameId !== storedFrameId) {
    patch.profileFrameId = selectedFrameId;
  }

  if (selectedThemeId !== storedThemeId) {
    patch.profileThemeId = selectedThemeId;
  }

  return patch;
}
