import { getSupabase } from "./supabase";

export type StaffUser = {
  id: number;
  discordId: string;
  discordUsername: string;
  displayName: string;
  discordRoles: string[];
  createdAt: string;
};

type StaffUserRow = {
  id: number;
  discord_id: string;
  discord_username: string;
  display_name: string;
  discord_roles: string[] | null;
  created_at: string;
};

function rowToUser(row: StaffUserRow): StaffUser {
  return {
    id: row.id,
    discordId: row.discord_id,
    discordUsername: row.discord_username,
    displayName: row.display_name,
    discordRoles: Array.isArray(row.discord_roles) ? row.discord_roles : [],
    createdAt: row.created_at,
  };
}

export async function getStaffUserById(id: number) {
  const { data, error } = await getSupabase()
    .from("staff_users")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToUser(data as StaffUserRow) : null;
}

export async function getStaffUserByDiscordId(discordId: string) {
  const { data, error } = await getSupabase()
    .from("staff_users")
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
}) {
  const displayName = discord.nick?.trim() || discord.globalName?.trim() || discord.username;

  const { data, error } = await getSupabase()
    .from("staff_users")
    .upsert(
      {
        discord_id: discord.id,
        discord_username: discord.username,
        display_name: displayName,
        discord_roles: discord.roles,
      },
      { onConflict: "discord_id" },
    )
    .select("*")
    .single();

  if (error) throw error;
  return rowToUser(data as StaffUserRow);
}

export function formatReviewerLabel(user: StaffUser) {
  return `${user.displayName} (@${user.discordUsername})`;
}
