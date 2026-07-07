import { resolveUserAvatar } from "./discord-oauth";

const DISCORD_API = "https://discord.com/api/v10";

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
  bot?: boolean;
};

type DiscordMember = {
  nick: string | null;
  roles: string[];
  avatar: string | null;
  joined_at: string | null;
  user: DiscordUser;
};

export type RosterMember = {
  id: string;
  name: string;
  discordUsername: string;
  avatarUrl: string;
  roleName: string;
  roleColor: string | null;
  rolePosition: number;
  category: string;
};

export function parseRoleIds(configured: string | undefined, fallback: string) {
  const value = configured?.trim() || fallback;
  return value
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

export function roleColorHex(color: number) {
  if (!color) return null;
  return `#${color.toString(16).padStart(6, "0")}`;
}

function compareRolesByConfiguredOrder(
  a: DiscordRole,
  b: DiscordRole,
  roleIds: string[],
): number {
  const indexA = roleIds.indexOf(a.id);
  const indexB = roleIds.indexOf(b.id);
  const rankA = indexA === -1 ? Number.MAX_SAFE_INTEGER : indexA;
  const rankB = indexB === -1 ? Number.MAX_SAFE_INTEGER : indexB;
  if (rankA !== rankB) return rankA - rankB;
  return b.position - a.position;
}

export function avatarUrl(user: DiscordUser) {
  if (user.avatar) {
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`;
  }

  const index = Number((BigInt(user.id) >> BigInt(22)) % BigInt(6));
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}

export function memberAvatarUrl(
  member: Pick<DiscordMember, "avatar" | "user">,
  guildId: string,
): string {
  return resolveUserAvatar({
    userId: member.user.id,
    userAvatar: member.user.avatar,
    guildId,
    memberAvatar: member.avatar,
  });
}

type FetchRosterMembersOptions = {
  roleIds: string[];
  categoryResolver: (roleId: string) => string | null;
  excludedUserIds?: Set<string>;
  defaultCategory?: string;
  live?: boolean;
};

async function discordFetch(
  url: string | URL,
  botToken: string,
  live = false,
) {
  return fetch(url, {
    headers: { Authorization: `Bot ${botToken}` },
    ...(live ? { cache: "no-store" as const } : {}),
  });
}

export function getDiscordRosterConfig():
  | { botToken: string; guildId: string }
  | null {
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();

  if (!botToken || !guildId) {
    return null;
  }

  return { botToken, guildId };
}

export async function fetchAllGuildMembers(
  botToken: string,
  guildId: string,
  live = false,
) {
  const members: DiscordMember[] = [];
  let after: string | undefined;

  while (true) {
    const url = new URL(`${DISCORD_API}/guilds/${guildId}/members`);
    url.searchParams.set("limit", "1000");
    if (after) url.searchParams.set("after", after);

    const response = await discordFetch(url, botToken, live);

    if (!response.ok) {
      throw new Error(await response.text());
    }

    const batch = (await response.json()) as DiscordMember[];
    members.push(...batch);

    if (batch.length < 1000) break;
    after = batch[batch.length - 1]?.user.id;
  }

  return members;
}

async function fetchGuildRoles(botToken: string, guildId: string, live = false) {
  const response = await discordFetch(
    `${DISCORD_API}/guilds/${guildId}/roles`,
    botToken,
    live,
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return (await response.json()) as DiscordRole[];
}

export async function fetchRosterMembers({
  roleIds,
  categoryResolver,
  excludedUserIds = new Set(),
  defaultCategory = "other",
  live = false,
}: FetchRosterMembersOptions): Promise<RosterMember[]> {
  const config = getDiscordRosterConfig();

  if (!config) {
    return [];
  }

  const { botToken, guildId } = config;

  const rosterRoleIds = new Set(roleIds);
  const [roles, members] = await Promise.all([
    fetchGuildRoles(botToken, guildId, live),
    fetchAllGuildMembers(botToken, guildId, live),
  ]);

  const roleMap = new Map(roles.map((role) => [role.id, role]));
  const roster: RosterMember[] = [];

  for (const member of members) {
    if (member.user.bot || excludedUserIds.has(member.user.id)) continue;

    const matchedRoles = member.roles
      .filter((roleId) => rosterRoleIds.has(roleId))
      .map((roleId) => roleMap.get(roleId))
      .filter((role): role is DiscordRole => Boolean(role))
      .sort((a, b) => compareRolesByConfiguredOrder(a, b, roleIds));

    if (matchedRoles.length === 0) continue;

    const topRole = matchedRoles[0];
    const serverName =
      member.nick ?? member.user.global_name ?? member.user.username;

    roster.push({
      id: member.user.id,
      name: serverName,
      discordUsername: member.user.username,
      avatarUrl: memberAvatarUrl(member, guildId),
      roleName: topRole.name,
      roleColor: roleColorHex(topRole.color),
      rolePosition: topRole.position,
      category: categoryResolver(topRole.id) ?? defaultCategory,
    });
  }

  return roster.sort((a, b) => {
    if (b.rolePosition !== a.rolePosition) {
      return b.rolePosition - a.rolePosition;
    }
    return a.name.localeCompare(b.name);
  });
}

// Highest-position Discord role name from `allowedRoleIds` that the member holds.
export async function resolveTopRoleNameForMember(
  memberRoleIds: string[],
  allowedRoleIds: string[],
  live = true,
): Promise<string | null> {
  const botToken = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID;

  if (!botToken || !guildId || allowedRoleIds.length === 0) {
    return null;
  }

  const allowed = new Set(allowedRoleIds);

  try {
    const roles = await fetchGuildRoles(botToken, guildId, live);
    const roleMap = new Map(roles.map((role) => [role.id, role]));

    const matched = memberRoleIds
      .filter((roleId) => allowed.has(roleId))
      .map((roleId) => roleMap.get(roleId))
      .filter((role): role is DiscordRole => Boolean(role))
      .sort((a, b) => compareRolesByConfiguredOrder(a, b, allowedRoleIds));

    return matched[0]?.name ?? null;
  } catch {
    return null;
  }
}

export function groupRosterMembers<TCategory extends string>(
  members: RosterMember[],
  categories: readonly TCategory[],
): Record<TCategory, RosterMember[]> {
  const grouped = Object.fromEntries(
    categories.map((category) => [category, [] as RosterMember[]]),
  ) as Record<TCategory, RosterMember[]>;

  for (const member of members) {
    const category = member.category as TCategory;
    if (grouped[category]) {
      grouped[category].push(member);
    }
  }

  return grouped;
}
