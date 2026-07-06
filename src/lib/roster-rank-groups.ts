import { unstable_cache } from "next/cache";

import { getRosterDiscordRoleIds } from "@/lib/roster-discord-rank";
import type { RosterMemberCard } from "@/lib/roster-types";

const DISCORD_API = "https://discord.com/api/v10";

export type RosterRankGroup = {
  rank: string;
  members: RosterMemberCard[];
};

function normalizeRank(rank: string | null | undefined): string {
  return (rank ?? "").trim().toLowerCase();
}

function compareMembers(a: RosterMemberCard, b: RosterMemberCard): number {
  if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
  return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
}

export function groupRosterMembersByRank(
  members: RosterMemberCard[],
  rankOrder: string[],
): RosterRankGroup[] {
  const byRank = new Map<string, RosterMemberCard[]>();
  const rankLabels = new Map<string, string>();

  for (const member of members) {
    const label = member.rank?.trim() || "Unassigned";
    const key = normalizeRank(member.rank);
    const list = byRank.get(key);
    if (list) list.push(member);
    else byRank.set(key, [member]);
    if (!rankLabels.has(key)) rankLabels.set(key, label);
  }

  const groups: RosterRankGroup[] = [];
  const used = new Set<string>();

  for (const rank of rankOrder) {
    const key = normalizeRank(rank);
    const list = byRank.get(key);
    if (!list?.length) continue;
    used.add(key);
    groups.push({
      rank: rankLabels.get(key) ?? rank,
      members: [...list].sort(compareMembers),
    });
  }

  const unassignedKey = normalizeRank(null);
  const unassigned = byRank.get(unassignedKey);
  if (unassigned?.length && !used.has(unassignedKey)) {
    used.add(unassignedKey);
    groups.push({
      rank: "Unassigned",
      members: [...unassigned].sort(compareMembers),
    });
  }

  const extras = [...byRank.entries()]
    .filter(([key, list]) => !used.has(key) && list.length > 0)
    .sort(([keyA], [keyB]) =>
      (rankLabels.get(keyA) ?? keyA).localeCompare(
        rankLabels.get(keyB) ?? keyB,
        undefined,
        { sensitivity: "base" },
      ),
    )
    .map(([key, list]) => ({
      rank: rankLabels.get(key) ?? key,
      members: [...list].sort(compareMembers),
    }));

  return [...groups, ...extras];
}

async function fetchRosterRankOrderUncached(slug: string): Promise<string[]> {
  const roleIds = getRosterDiscordRoleIds(slug);
  if (!roleIds?.length) return [];

  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!botToken || !guildId) return [];

  const response = await fetch(`${DISCORD_API}/guilds/${guildId}/roles`, {
    headers: { Authorization: `Bot ${botToken}` },
  });

  if (!response.ok) return [];

  const roles = (await response.json()) as { id: string; name: string }[];
  const roleMap = new Map(roles.map((role) => [role.id, role.name]));

  return roleIds
    .map((roleId) => roleMap.get(roleId))
    .filter((name): name is string => Boolean(name));
}

export async function getRosterRankOrder(slug: string): Promise<string[]> {
  const cached = unstable_cache(
    () => fetchRosterRankOrderUncached(slug),
    [`roster-rank-order-v2-${slug}`],
    { revalidate: 3600 },
  );

  return cached();
}
