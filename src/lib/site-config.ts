function normalizeDiscordInvite(value: string | undefined) {
  const invite = value?.trim() || "aXPGadWAe4";

  if (invite.startsWith("http://") || invite.startsWith("https://")) {
    return invite;
  }

  const code = invite.replace(/^discord\.gg\//i, "");
  return `https://discord.gg/${code}`;
}

const DEFAULT_CAD_URL = "https://6mcad.vercel.app";

function siteHostname(): string | null {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim();

  if (!raw) return null;

  try {
    const withProtocol = raw.startsWith("http") ? raw : `https://${raw}`;
    return new URL(withProtocol).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/** Full URL for the Sentinel CAD app (separate from this community website). */
export function getCadUrl(): string {
  const raw =
    process.env.CAD_URL?.trim() ||
    process.env.NEXT_PUBLIC_CAD_URL?.trim() ||
    DEFAULT_CAD_URL;

  let url = raw;
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = `https://${url}`;
  }

  try {
    const parsed = new URL(url);
    const siteHost = siteHostname();
    if (siteHost && parsed.hostname.toLowerCase() === siteHost) {
      return DEFAULT_CAD_URL;
    }
    return parsed.origin;
  } catch {
    return DEFAULT_CAD_URL;
  }
}

export const siteConfig = {
  name: process.env.NEXT_PUBLIC_SERVER_NAME ?? "GTA 6 RP",
  tagline: process.env.NEXT_PUBLIC_SERVER_TAGLINE ?? "Serious Roleplay. Real stories.",
  discordInvite: normalizeDiscordInvite(process.env.NEXT_PUBLIC_DISCORD_INVITE),
  get cadUrl() {
    return getCadUrl();
  },
};

export const staffRole = "Moderator" as const;
