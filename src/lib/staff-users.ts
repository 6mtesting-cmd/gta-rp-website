import { getSupabase } from "./supabase";
import type { StaffRole } from "./roles";

export type StaffUser = {
  id: number;
  discordId: string;
  name: string;
  email: string | null;
  role: StaffRole | null;
  image: string | null;
  customImage: string | null;
  bio: string | null;
  coverColor: string | null;
  coverImage: string | null;
  isBanned: boolean;
  isWebmaster: boolean;
  serverJoinDate: string | null;
  lastActive: string | null;
  lastSeenNotificationsAt: string | null;
  memberSince: string | null;
  createdAt: string;
  updatedAt: string | null;
};

type StaffUserRow = {
  id: number;
  discord_id: string;
  name: string;
  email: string | null;
  role: string | null;
  image: string | null;
  custom_image: string | null;
  bio: string | null;
  cover_color: string | null;
  cover_image: string | null;
  is_banned: boolean;
  is_webmaster: boolean;
  server_join_date: string | null;
  last_active: string | null;
  last_seen_notifications_at: string | null;
  member_since: string | null;
  created_at: string;
  updated_at: string | null;
};

function rowToUser(row: StaffUserRow): StaffUser {
  return {
    id: row.id,
    discordId: row.discord_id,
    name: row.name,
    email: row.email,
    role: (row.role as StaffRole | null) ?? null,
    image: row.image,
    customImage: row.custom_image,
    bio: row.bio,
    coverColor: row.cover_color,
    coverImage: row.cover_image,
    isBanned: row.is_banned,
    isWebmaster: row.is_webmaster,
    serverJoinDate: row.server_join_date,
    lastActive: row.last_active,
    lastSeenNotificationsAt: row.last_seen_notifications_at,
    memberSince: row.member_since,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getStaffUserById(id: number) {
  const { data, error } = await getSupabase()
    .from("users")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToUser(data as StaffUserRow) : null;
}

export async function getStaffUserByDiscordId(discordId: string) {
  const { data, error } = await getSupabase()
    .from("users")
    .select("*")
    .eq("discord_id", discordId)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToUser(data as StaffUserRow) : null;
}

export async function upsertStaffUserFromDiscord(discord: {
  id: string;
  name: string;
  role: StaffRole | null;
  image: string | null;
  serverJoinDate: string | null;
}) {
  // Only identity/Discord-sourced columns are written; user-edited fields
  // (bio, cover_*, custom_image), email, is_webmaster, is_banned, and
  // member_since are left untouched on update.
  const { data, error } = await getSupabase()
    .from("users")
    .upsert(
      {
        discord_id: discord.id,
        name: discord.name,
        role: discord.role,
        image: discord.image,
        server_join_date: discord.serverJoinDate,
        last_active: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "discord_id" },
    )
    .select("*")
    .single();

  if (error) throw error;
  return rowToUser(data as StaffUserRow);
}

// Passive activity update used to drive the online indicator. Throttled to at
// most once per minute per user so it can be called on every authed request.
export async function touchLastActive(userId: number) {
  const cutoff = new Date(Date.now() - 60_000).toISOString();
  const { error } = await getSupabase()
    .from("users")
    .update({ last_active: new Date().toISOString() })
    .eq("id", userId)
    .or(`last_active.is.null,last_active.lt.${cutoff}`);

  if (error) throw error;
}

export function formatReviewerLabel(user: StaffUser) {
  return `${user.name} (@${user.discordId})`;
}

// Public-safe shape for the members directory. Never includes email or other
// sensitive columns.
export type MemberListItem = {
  discordId: string;
  name: string;
  image: string | null;
  role: string | null;
  lastActive: string | null;
};

type MemberListRow = Pick<
  StaffUserRow,
  "discord_id" | "name" | "image" | "role" | "last_active"
>;

const MEMBER_LIST_COLUMNS = "discord_id, name, image, role, last_active";

function rowToMember(row: MemberListRow): MemberListItem {
  return {
    discordId: row.discord_id,
    name: row.name,
    image: row.image,
    role: row.role,
    lastActive: row.last_active,
  };
}

export async function listMembers(limit = 60): Promise<MemberListItem[]> {
  const { data, error } = await getSupabase()
    .from("users")
    .select(MEMBER_LIST_COLUMNS)
    .eq("is_banned", false)
    .order("last_active", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return ((data as MemberListRow[] | null) ?? []).map(rowToMember);
}

export async function searchMembers(
  query: string,
  limit = 60,
): Promise<MemberListItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return listMembers(limit);

  // Escape PostgREST `or` filter metacharacters so user input can't break out
  // of the ilike pattern (commas/parens are filter separators).
  const escaped = trimmed.replace(/[,()\\]/g, "\\$&");
  const pattern = `%${escaped}%`;

  const { data, error } = await getSupabase()
    .from("users")
    .select(MEMBER_LIST_COLUMNS)
    .eq("is_banned", false)
    .or(`name.ilike.${pattern},discord_id.ilike.${pattern}`)
    .order("last_active", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return ((data as MemberListRow[] | null) ?? []).map(rowToMember);
}
