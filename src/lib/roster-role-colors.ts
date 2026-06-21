import { roleColorHex } from "./discord-roster";
import { getRosterDiscordRoleIds } from "./roster-discord-rank";

const DISCORD_API = "https://discord.com/api/v10";

export type RosterRankColorMap = Record<string, string | null>;

export async function fetchRosterRankColorMap(
  slug: string,
): Promise<RosterRankColorMap> {
  const roleIds = getRosterDiscordRoleIds(slug);
  if (!roleIds?.length) return {};

  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!botToken || !guildId) return {};

  try {
    const response = await fetch(`${DISCORD_API}/guilds/${guildId}/roles`, {
      headers: { Authorization: `Bot ${botToken}` },
      next: { revalidate: 300 },
    });
    if (!response.ok) return {};

    const roles = (await response.json()) as { id: string; name: string; color: number }[];
    const allowed = new Set(roleIds);
    const map: RosterRankColorMap = {};

    for (const role of roles) {
      if (!allowed.has(role.id)) continue;
      map[role.name] = roleColorHex(role.color);
    }

    return map;
  } catch (error) {
    console.error(`Failed to load roster rank colors for ${slug}:`, error);
    return {};
  }
}

export function rosterMemberAccentColor(
  slug: string,
  dir:
    | {
        roleColor: string | null;
        leoRoleColor: string | null;
      }
    | undefined,
): string | null {
  if (!dir) return null;
  if (slug === "police") return dir.leoRoleColor;
  return dir.roleColor;
}
