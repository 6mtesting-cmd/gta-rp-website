import { getSupabase } from "./supabase";

export type StaffUser = {
  id: number;
  discordId: string;
  discordUsername: string;
  displayName: string;
  discordRoles: string[];
  image: string | null;
  customImage: string | null;
  bio: string | null;
  coverColor: string | null;
  coverImage: string | null;
  lastActive: string | null;
  memberSince: string | null;
  createdAt: string;
};

type StaffUserRow = {
  id: number;
  discord_id: string;
  discord_username: string;
  display_name: string;
  discord_roles: string[] | null;
  image: string | null;
  custom_image: string | null;
  bio: string | null;
  cover_color: string | null;
  cover_image: string | null;
  last_active: string | null;
  member_since: string | null;
  created_at: string;
};

function rowToUser(row: StaffUserRow): StaffUser {
  return {
    id: row.id,
    discordId: row.discord_id,
    discordUsername: row.discord_username,
    displayName: row.display_name,
    discordRoles: Array.isArray(row.discord_roles) ? row.discord_roles : [],
    image: row.image,
    customImage: row.custom_image,
    bio: row.bio,
    coverColor: row.cover_color,
    coverImage: row.cover_image,
    lastActive: row.last_active,
    memberSince: row.member_since,
    createdAt: row.created_at,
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
  username: string;
  globalName: string | null;
  nick: string | null;
  roles: string[];
  image: string | null;
}) {
  const displayName = discord.nick?.trim() || discord.globalName?.trim() || discord.username;

  // Only identity/Discord-sourced columns are written here; user-edited fields
  // (bio, cover_*, custom_image) and member_since are left untouched on update.
  const { data, error } = await getSupabase()
    .from("users")
    .upsert(
      {
        discord_id: discord.id,
        discord_username: discord.username,
        display_name: displayName,
        discord_roles: discord.roles,
        image: discord.image,
        last_active: new Date().toISOString(),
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
  return `${user.displayName} (@${user.discordUsername})`;
}
