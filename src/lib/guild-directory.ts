import { unstable_cache } from "next/cache";

import { getPoliceRoleIds } from "./discord-police";
import { memberAvatarUrl, roleColorHex } from "./discord-roster";
import { getDiscordGuildRoles } from "./discord-guild-roles";
import { hasClassifiedDiscordRole } from "./manual-accolades";
import { resolveTopRankInRoleSet } from "./profile-ranks";

const DISCORD_API = "https://discord.com/api/v10";

export type GuildDirectoryEntry = {
  name: string;
  image: string | null;
  roleColor: string | null;
  leoRoleColor: string | null;
  isClassified: boolean;
};

type DiscordRole = {
  id: string;
  name: string;
  color: number;
  position: number;
};

type DiscordUser = {
  id: string;
  username: string;
  global_name: string | null;
  avatar: string | null;
};

type DiscordMember = {
  nick: string | null;
  roles: string[];
  avatar: string | null;
  user: DiscordUser;
};

type DirectoryTuple = [string, GuildDirectoryEntry];
type GuildDirectoryFetchResult = {
  available: boolean;
  entries: DirectoryTuple[];
};

const unavailableGuildDirectories = new WeakSet<
  Map<string, GuildDirectoryEntry>
>();

async function botFetch(url: string | URL, botToken: string) {
  return fetch(url, {
    headers: { Authorization: `Bot ${botToken}` },
  });
}

async function fetchAllGuildMembers(
  botToken: string,
  guildId: string,
): Promise<DiscordMember[]> {
  const members: DiscordMember[] = [];
  let after: string | undefined;

  while (true) {
    const url = new URL(`${DISCORD_API}/guilds/${guildId}/members`);
    url.searchParams.set("limit", "1000");
    if (after) url.searchParams.set("after", after);

    const response = await botFetch(url, botToken);
    if (!response.ok) {
      throw new Error(await response.text());
    }

    const batch = (await response.json()) as DiscordMember[];
    members.push(...batch);

    if (batch.length < 1000) break;
    after = batch[batch.length - 1]?.user.id;
    if (!after) break;
  }

  return members;
}

async function fetchGuildDirectoryResult(): Promise<GuildDirectoryFetchResult> {
  const botToken = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID;

  if (!botToken || !guildId) return { available: false, entries: [] };

  try {
    const [roles, members] = await Promise.all([
      getDiscordGuildRoles(),
      fetchAllGuildMembers(botToken, guildId),
    ]);

    const roleMap = new Map(roles.map((role) => [role.id, role]));
    const tuples: DirectoryTuple[] = [];

    for (const member of members) {
      const name =
        member.nick ?? member.user.global_name ?? member.user.username;

      const topRole = member.roles
        .map((roleId) => roleMap.get(roleId))
        .filter((role): role is DiscordRole => Boolean(role))
        .sort((a, b) => b.position - a.position)[0];

      const leoRank = resolveTopRankInRoleSet(
        member.roles,
        getPoliceRoleIds(),
        roles,
      );

      tuples.push([
        member.user.id,
        {
          name,
          image: memberAvatarUrl(member, guildId),
          roleColor: topRole ? roleColorHex(topRole.color) : null,
          leoRoleColor: leoRank?.color ?? null,
          isClassified: hasClassifiedDiscordRole(member.roles),
        },
      ]);
    }

    return { available: true, entries: tuples };
  } catch {
    // Never throw — a Discord outage should degrade to stored snapshots.
    return { available: false, entries: [] };
  }
}

const getCachedGuildDirectoryResult = unstable_cache(
  fetchGuildDirectoryResult,
  ["guild-directory-v6"],
  { revalidate: 60 },
);

export async function getGuildDirectory(): Promise<
  Map<string, GuildDirectoryEntry>
> {
  const result = await getCachedGuildDirectoryResult();
  const directory = new Map(result.entries);
  if (!result.available) {
    unavailableGuildDirectories.add(directory);
  }
  return directory;
}

export function isGuildDirectoryUnavailable(
  directory: Map<string, GuildDirectoryEntry>,
): boolean {
  return unavailableGuildDirectories.has(directory);
}
