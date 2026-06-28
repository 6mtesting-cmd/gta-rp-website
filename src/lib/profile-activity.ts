import { getSupabase } from "./supabase";

export type ProfileActivityItem = {
  id: string;
  message: string;
  createdAt: string;
  href: string | null;
};

const ACTIVITY_LIMIT = 20;

function mergeSort(items: ProfileActivityItem[]): ProfileActivityItem[] {
  return [...items]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, ACTIVITY_LIMIT);
}

async function followerNames(
  followerIds: number[],
): Promise<Map<number, { name: string; discordId: string }>> {
  if (followerIds.length === 0) return new Map();

  const { data, error } = await getSupabase()
    .from("users")
    .select("id, name, discord_id")
    .in("id", followerIds);

  if (error) return new Map();

  const map = new Map<number, { name: string; discordId: string }>();
  for (const row of data ?? []) {
    map.set(row.id as number, {
      name: row.name as string,
      discordId: row.discord_id as string,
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
    const names = await followerNames(
      rows.map((row) => row.follower_id as number),
    );
    for (const row of rows) {
      const person = names.get(row.follower_id as number);
      items.push({
        id: `follow-${row.id}`,
        message: person
          ? `${person.name} started following you`
          : "Someone started following you",
        createdAt: row.created_at as string,
        href: person ? `/profile/${person.discordId}` : null,
      });
    }
  }

  if (!accoladesResult.error) {
    for (const row of accoladesResult.data ?? []) {
      items.push({
        id: `accolade-${row.id}`,
        message: `Received the "${row.label}" accolade`,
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
