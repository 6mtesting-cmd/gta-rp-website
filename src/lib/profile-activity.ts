import { resolveDisplayName } from "./classified-display";
import { getGuildDirectory } from "./guild-directory";
import {
  isExampleOnlyAccolade,
  isRedactedAccolade,
  normalizeStoredAccoladeLabel,
} from "./manual-accolades";
import { getSupabase } from "./supabase";

export type ProfileActivityItem = {
  id: string;
  message: string;
  createdAt: string;
  href: string | null;
};

const ACTIVITY_LIMIT = 20;

type FollowerIdentity = {
  name: string;
  discordId: string;
  isClassified: boolean;
};

function mergeSort(items: ProfileActivityItem[]): ProfileActivityItem[] {
  return [...items]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, ACTIVITY_LIMIT);
}

async function classifiedAccoladeUserIds(
  userIds: number[],
): Promise<Set<number> | null> {
  if (userIds.length === 0) return new Set();

  const { data, error } = await getSupabase()
    .from("profile_accolades")
    .select("user_id, label")
    .in("user_id", userIds);

  if (error) return null;

  const classified = new Set<number>();
  for (const row of data ?? []) {
    const label =
      typeof row.label === "string"
        ? normalizeStoredAccoladeLabel(row.label)
        : "";
    if (isRedactedAccolade(label)) {
      classified.add(row.user_id as number);
    }
  }

  return classified;
}

async function followerIdentities(
  followerIds: number[],
): Promise<Map<number, FollowerIdentity>> {
  if (followerIds.length === 0) return new Map();
  const uniqueFollowerIds = [...new Set(followerIds)];

  const { data, error } = await getSupabase()
    .from("users")
    .select("id, name, discord_id")
    .in("id", uniqueFollowerIds);

  if (error) return new Map();

  const [guildDirectory, manuallyClassifiedIds] = await Promise.all([
    getGuildDirectory(),
    classifiedAccoladeUserIds(uniqueFollowerIds),
  ]);

  const map = new Map<number, FollowerIdentity>();
  for (const row of data ?? []) {
    const id = row.id as number;
    const name = row.name as string;
    const discordId = row.discord_id as string;
    // If manual classification cannot be checked, avoid emitting identities.
    const isClassified =
      manuallyClassifiedIds === null ||
      manuallyClassifiedIds.has(id) ||
      (guildDirectory.get(discordId)?.isClassified ?? false);

    map.set(row.id as number, {
      name: resolveDisplayName(name, isClassified, discordId, null),
      discordId,
      isClassified,
    });
  }
  return map;
}

export async function listProfileActivity(input: {
  userId: number;
  discordId: string;
}): Promise<ProfileActivityItem[]> {
  const supabase = getSupabase();
  const items: ProfileActivityItem[] = [];

  const [followsResult, accoladesResult, applicationsResult, rosterResult] =
    await Promise.all([
      supabase
        .from("follows")
        .select("id, created_at, follower_id")
        .eq("following_id", input.userId)
        .order("created_at", { ascending: false })
        .limit(ACTIVITY_LIMIT),
      supabase
        .from("profile_accolades")
        .select("id, label, created_at")
        .eq("user_id", input.userId)
        .order("created_at", { ascending: false })
        .limit(ACTIVITY_LIMIT),
      supabase
        .from("application_submissions")
        .select("id, application_type, status, created_at")
        .eq("user_id", input.userId)
        .in("status", ["accepted", "denied"])
        .order("created_at", { ascending: false })
        .limit(ACTIVITY_LIMIT),
      supabase
        .from("roster_members")
        .select("id, created_at, rosters!inner(name, slug)")
        .eq("discord_id", input.discordId)
        .eq("hidden", false)
        .order("created_at", { ascending: false })
        .limit(ACTIVITY_LIMIT),
    ]);

  if (!followsResult.error) {
    const rows = followsResult.data ?? [];
    const identities = await followerIdentities(
      rows.map((row) => row.follower_id as number),
    );
    for (const row of rows) {
      const person = identities.get(row.follower_id as number);
      items.push({
        id: `follow-${row.id}`,
        message: person && !person.isClassified
          ? `${person.name} started following you`
          : "Someone started following you",
        createdAt: row.created_at as string,
        href:
          person && !person.isClassified ? `/profile/${person.discordId}` : null,
      });
    }
  }

  if (!accoladesResult.error) {
    for (const row of accoladesResult.data ?? []) {
      const label =
        typeof row.label === "string"
          ? normalizeStoredAccoladeLabel(row.label)
          : "";
      if (!label || isExampleOnlyAccolade(label) || isRedactedAccolade(label)) {
        continue;
      }

      items.push({
        id: `accolade-${row.id}`,
        message: `Received the "${label}" accolade`,
        createdAt: row.created_at as string,
        href: `/profile/${input.discordId}`,
      });
    }
  }

  if (!applicationsResult.error) {
    for (const row of applicationsResult.data ?? []) {
      const status = row.status as string;
      const type = row.application_type as string;
      items.push({
        id: `application-${row.id}`,
        message:
          status === "accepted"
            ? `Application accepted for ${type}`
            : `Application update for ${type}`,
        createdAt: row.created_at as string,
        href: "/applications/status",
      });
    }
  }

  if (!rosterResult.error) {
    for (const row of rosterResult.data ?? []) {
      const roster = row.rosters as
        | { name: string; slug: string }
        | { name: string; slug: string }[]
        | null;
      const entry = Array.isArray(roster) ? roster[0] : roster;
      if (!entry) continue;
      items.push({
        id: `roster-${row.id}`,
        message: `Added to the ${entry.name} roster`,
        createdAt: row.created_at as string,
        href: `/roster/${entry.slug}`,
      });
    }
  }

  return mergeSort(items);
}
