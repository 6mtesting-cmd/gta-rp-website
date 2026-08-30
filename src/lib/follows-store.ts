import { getSupabase } from "./supabase";
import { resolveClassifiedDisplayName } from "./classified-members";
import { getGuildDirectory } from "./guild-directory";
import { createNotification } from "./notifications-store";
import type { ProfileUserCard } from "./profile-types";
import { getStaffUserById } from "./staff-users";

const LIST_CAP = 100;

type StaffUserCardRow = {
  discord_id: string;
  name: string;
  image: string | null;
};

function rowToCard(row: StaffUserCardRow): ProfileUserCard {
  return {
    discordId: row.discord_id,
    name: row.name,
    image: row.image,
  };
}

// Idempotent follow: no-op on self-follow, and ignores the duplicate-key error
// from the UNIQUE(follower_id, following_id) constraint so re-follows are safe.
export async function followUser(
  followerId: number,
  followingId: number,
): Promise<void> {
  if (followerId === followingId) return;

  const { error } = await getSupabase()
    .from("follows")
    .upsert(
      { follower_id: followerId, following_id: followingId },
      { onConflict: "follower_id,following_id", ignoreDuplicates: true },
    );

  if (error) throw error;

  const follower = await getStaffUserById(followerId).catch(() => null);
  const followerDisplay = follower
    ? await getGuildDirectory()
        .then((directory) =>
          resolveClassifiedDisplayName(follower, directory, null),
        )
        .catch(() => null)
    : null;
  let message = "You have a new follower.";
  let link: string | undefined;
  if (follower && followerDisplay && !followerDisplay.isClassified) {
    message = `${followerDisplay.name} followed you.`;
    link = `/profile/${follower.discordId}`;
  }

  await createNotification({
    userId: followingId,
    type: "follow",
    message,
    link,
  });
}

export async function unfollowUser(
  followerId: number,
  followingId: number,
): Promise<void> {
  const { error } = await getSupabase()
    .from("follows")
    .delete()
    .eq("follower_id", followerId)
    .eq("following_id", followingId);

  if (error) throw error;
}

export async function isFollowing(
  followerId: number,
  followingId: number,
): Promise<boolean> {
  const { count, error } = await getSupabase()
    .from("follows")
    .select("id", { count: "exact", head: true })
    .eq("follower_id", followerId)
    .eq("following_id", followingId);

  if (error) throw error;
  return (count ?? 0) > 0;
}

export async function countFollowers(userId: number): Promise<number> {
  const { count, error } = await getSupabase()
    .from("follows")
    .select("id", { count: "exact", head: true })
    .eq("following_id", userId);

  if (error) throw error;
  return count ?? 0;
}

export async function countFollowing(userId: number): Promise<number> {
  const { count, error } = await getSupabase()
    .from("follows")
    .select("id", { count: "exact", head: true })
    .eq("follower_id", userId);

  if (error) throw error;
  return count ?? 0;
}

// Resolves a set of users rows by primary key into profile cards,
// preserving the caller's ordering (newest-follow first).
async function loadUserCards(userIds: number[]): Promise<ProfileUserCard[]> {
  if (userIds.length === 0) return [];

  const { data, error } = await getSupabase()
    .from("users")
    .select("id, discord_id, name, image")
    .in("id", userIds);

  if (error) throw error;

  const byId = new Map<number, ProfileUserCard>();
  for (const row of (data ?? []) as (StaffUserCardRow & { id: number })[]) {
    byId.set(row.id, rowToCard(row));
  }

  return userIds
    .map((id) => byId.get(id))
    .filter((card): card is ProfileUserCard => Boolean(card));
}

// Users who follow `userId`, newest first, capped.
export async function listFollowers(userId: number): Promise<ProfileUserCard[]> {
  const { data, error } = await getSupabase()
    .from("follows")
    .select("follower_id")
    .eq("following_id", userId)
    .order("created_at", { ascending: false })
    .limit(LIST_CAP);

  if (error) throw error;

  const ids = ((data ?? []) as { follower_id: number }[]).map(
    (row) => row.follower_id,
  );
  return loadUserCards(ids);
}

// Users `userId` follows, newest first, capped.
export async function listFollowing(userId: number): Promise<ProfileUserCard[]> {
  const { data, error } = await getSupabase()
    .from("follows")
    .select("following_id")
    .eq("follower_id", userId)
    .order("created_at", { ascending: false })
    .limit(LIST_CAP);

  if (error) throw error;

  const ids = ((data ?? []) as { following_id: number }[]).map(
    (row) => row.following_id,
  );
  return loadUserCards(ids);
}

export async function listMutualFollowers(
  viewerId: number,
  profileUserId: number,
): Promise<ProfileUserCard[]> {
  if (viewerId === profileUserId) return [];

  const { data: followingData, error: followingError } = await getSupabase()
    .from("follows")
    .select("following_id")
    .eq("follower_id", viewerId);

  if (followingError) throw followingError;

  const followingIds = ((followingData ?? []) as { following_id: number }[]).map(
    (row) => row.following_id,
  );
  if (followingIds.length === 0) return [];

  const { data, error } = await getSupabase()
    .from("follows")
    .select("follower_id")
    .eq("following_id", profileUserId)
    .in("follower_id", followingIds)
    .order("created_at", { ascending: false })
    .limit(LIST_CAP);

  if (error) throw error;

  const ids = ((data ?? []) as { follower_id: number }[]).map(
    (row) => row.follower_id,
  );
  return loadUserCards(ids);
}
