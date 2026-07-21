import { unstable_cache } from "next/cache";

import { roleColorHex } from "./discord-roster";

const DISCORD_API = "https://discord.com/api/v10";

/** Discord guild role metadata used for rank names and colors across the site. */
export type DiscordGuildRole = {
  id: string;
  name: string;
  color: number;
  position: number;
};

async function fetchDiscordGuildRolesFromApi(): Promise<DiscordGuildRole[]> {
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!botToken || !guildId) return [];

  const response = await fetch(`${DISCORD_API}/guilds/${guildId}/roles`, {
    headers: { Authorization: `Bot ${botToken}` },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return (await response.json()) as DiscordGuildRole[];
}

async function fetchDiscordGuildRolesSafe(): Promise<DiscordGuildRole[]> {
  try {
    return await fetchDiscordGuildRolesFromApi();
  } catch (error) {
    console.error("Failed to fetch Discord guild roles:", error);
    return [];
  }
}

const getCachedDiscordGuildRoles = unstable_cache(
  fetchDiscordGuildRolesSafe,
  ["discord-guild-roles-v1"],
  { revalidate: 60 },
);

/** Shared guild role list, refreshed at most every 60 seconds. */
export async function getDiscordGuildRoles(): Promise<DiscordGuildRole[]> {
  return getCachedDiscordGuildRoles();
}

/** Always hits Discord — use for live profile rank colors. */
export async function fetchDiscordGuildRolesLive(): Promise<DiscordGuildRole[]> {
  return fetchDiscordGuildRolesSafe();
}

export function guildRoleColorById(
  roles: DiscordGuildRole[],
  roleId: string,
): string | null {
  const role = roles.find((entry) => entry.id === roleId);
  return role ? roleColorHex(role.color) : null;
}

export function guildRoleMap(
  roles: DiscordGuildRole[],
): Map<string, DiscordGuildRole> {
  return new Map(roles.map((role) => [role.id, role]));
}
