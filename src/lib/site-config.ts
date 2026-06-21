function normalizeDiscordInvite(value: string | undefined) {
  const invite = value?.trim() || "aXPGadWAe4";

  if (invite.startsWith("http://") || invite.startsWith("https://")) {
    return invite;
  }

  const code = invite.replace(/^discord\.gg\//i, "");
  return `https://discord.gg/${code}`;
}

export const siteConfig = {
  name: process.env.NEXT_PUBLIC_SERVER_NAME ?? "GTA 6 RP",
  tagline: process.env.NEXT_PUBLIC_SERVER_TAGLINE ?? "Serious Roleplay. Real stories.",
  discordInvite: normalizeDiscordInvite(process.env.NEXT_PUBLIC_DISCORD_INVITE),
  cadUrl:
    process.env.NEXT_PUBLIC_CAD_URL?.trim() || "https://6mcad.vercel.app",
};

export const staffRole = "Moderator" as const;
