function normalizeDiscordInvite(value: string | undefined) {
  const invite = value?.trim() || "aXPGadWAe4";

  if (invite.startsWith("http://") || invite.startsWith("https://")) {
    return invite;
  }

  const code = invite.replace(/^discord\.gg\//i, "");
  return `https://discord.gg/${code}`;
}

export type SitePhase = "beta" | "alpha" | "preview";

const SITE_PHASE_COPY: Record<
  SitePhase,
  { label: string; message: string }
> = {
  beta: {
    label: "Beta",
    message:
      "This site is still in development — features may change as we build toward launch.",
  },
  alpha: {
    label: "Alpha",
    message:
      "Early preview — things may break or change without notice while we build.",
  },
  preview: {
    label: "Preview",
    message: "Not all features are finished yet. Thanks for your patience.",
  },
};

function resolveSitePhase(): SitePhase | null {
  const raw = process.env.NEXT_PUBLIC_SITE_PHASE?.trim().toLowerCase();
  if (raw === "off" || raw === "false" || raw === "none") {
    return null;
  }

  if (!raw) {
    return "beta";
  }

  if (raw in SITE_PHASE_COPY) {
    return raw as SitePhase;
  }

  return "beta";
}

export function getSitePhaseNotice(): {
  phase: SitePhase;
  label: string;
  message: string;
} | null {
  const phase = resolveSitePhase();
  if (!phase) return null;

  const copy = SITE_PHASE_COPY[phase];
  const customMessage = process.env.NEXT_PUBLIC_SITE_PHASE_MESSAGE?.trim();

  return {
    phase,
    label: copy.label,
    message: customMessage || copy.message,
  };
}

export function getLogoInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export const siteLogoPath = "/leonida-state-logo.png";

export const siteConfig = {
  name: process.env.NEXT_PUBLIC_SERVER_NAME ?? "Leonida State",
  tagline: process.env.NEXT_PUBLIC_SERVER_TAGLINE ?? "Serious Roleplay. Real stories.",
  discordInvite: normalizeDiscordInvite(process.env.NEXT_PUBLIC_DISCORD_INVITE),
  phaseNotice: getSitePhaseNotice(),
};

export const staffRole = "Moderator" as const;
