import { getSupabase, isSupabaseConfigured } from "./supabase";
import { deriveRoleFromIds, type StaffRole } from "./roles";
import { fetchGuildMember, fetchDiscordUserById, resolveUserAvatar, resolveUserBanner } from "./discord-oauth";
import { pruneAutoRosterMembership } from "./roster-sync";
import { parseProfilePrivacy, type ProfilePrivacy } from "./profile-privacy";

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
  bannerImage: string | null;
  profileFrameId: string | null;
  profileThemeId: string | null;
  privacy: ProfilePrivacy;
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
  banner_image: string | null;
  profile_frame_id: string | null;
  profile_theme_id: string | null;
  profile_privacy: Record<string, unknown> | null;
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
    bannerImage: row.banner_image,
    profileFrameId: row.profile_frame_id?.trim() || null,
    profileThemeId: row.profile_theme_id?.trim() || null,
    privacy: parseProfilePrivacy(row.profile_privacy),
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

export function resolveProfileAvatarUrl(
  user: Pick<StaffUser, "customImage"> | null | undefined,
): string | null {
  return user?.customImage ?? null;
}

export async function getProfileAvatarsByDiscordIds(
  discordIds: string[],
): Promise<Map<string, string | null>> {
  const uniqueIds = [...new Set(discordIds.filter(Boolean))];
  if (uniqueIds.length === 0 || !isSupabaseConfigured()) return new Map();

  try {
    const { data, error } = await getSupabase()
      .from("users")
      .select("discord_id, custom_image")
      .in("discord_id", uniqueIds);

    if (error) throw error;

    const avatars = new Map<string, string | null>();
    for (const row of data ?? []) {
      const customImage = row.custom_image as string | null;
      if (customImage) avatars.set(row.discord_id, customImage);
    }
    return avatars;
  } catch (error) {
    console.error("getProfileAvatarsByDiscordIds failed:", error);
    return new Map();
  }
}

export async function upsertStaffUserFromDiscord(discord: {
  id: string;
  name: string;
  role: StaffRole | null;
  image: string | null;
  bannerImage?: string | null;
  serverJoinDate: string | null;
}) {
  // Only identity/Discord-sourced columns are written; user-edited fields
  // (bio, cover_*, custom_image), email, is_webmaster, is_banned, and
  // member_since are left untouched on update.
  const row: Record<string, string | null> = {
    discord_id: discord.id,
    name: discord.name,
    role: discord.role,
    image: discord.image,
    server_join_date: discord.serverJoinDate,
    last_active: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if ("bannerImage" in discord) {
    row.banner_image = discord.bannerImage ?? null;
  }

  const { data, error } = await getSupabase()
    .from("users")
    .upsert(row, { onConflict: "discord_id" })
    .select("*")
    .single();

  if (error) throw error;
  return rowToUser(data as StaffUserRow);
}

// Upserts a Discord guild member into the directory without touching
// last_active (so bulk sync does not mark everyone as online).
export async function upsertDirectoryMemberFromDiscord(discord: {
  id: string;
  name: string;
  role: StaffRole | null;
  image: string | null;
  serverJoinDate: string | null;
}) {
  const { data, error } = await getSupabase()
    .from("users")
    .upsert(
      {
        discord_id: discord.id,
        name: discord.name,
        role: discord.role,
        image: discord.image,
        server_join_date: discord.serverJoinDate,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "discord_id" },
    )
    .select("*")
    .single();

  if (error) throw error;
  return rowToUser(data as StaffUserRow);
}

// Keeps stored role + Discord join date aligned when a profile is viewed with
// live guild data. Does not touch name, avatar, or other user-edited fields.
export async function patchUserDiscordSync(
  discordId: string,
  patch: {
    role: StaffRole | null;
    serverJoinDate: string | null;
    bannerImage?: string | null;
  },
): Promise<void> {
  const update: Record<string, string | null> = {
    role: patch.role,
    server_join_date: patch.serverJoinDate,
    updated_at: new Date().toISOString(),
  };

  if ("bannerImage" in patch) {
    update.banner_image = patch.bannerImage ?? null;
  }

  const { error } = await getSupabase()
    .from("users")
    .update(update)
    .eq("discord_id", discordId);

  if (error) throw error;
}

// Backfills Discord join date when missing from the DB (needed for auto badges).
export async function ensureUserDiscordJoinDate(
  discordId: string,
  existing: string | null,
): Promise<string | null> {
  if (existing) return existing;

  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!botToken || !guildId) return null;

  try {
    const member = await fetchGuildMember(botToken, guildId, discordId);
    if (!member?.joined_at) return null;

    await patchUserDiscordSync(discordId, {
      role: deriveRoleFromIds(member.roles),
      serverJoinDate: member.joined_at,
    });
    return member.joined_at;
  } catch (error) {
    console.error("Failed to backfill Discord join date:", error);
    return existing;
  }
}

async function fetchStoredDiscordBanner(
  botToken: string,
  discordId: string,
): Promise<string | null> {
  const profile = await fetchDiscordUserById(botToken, discordId);
  if (!profile) return null;
  return resolveUserBanner(discordId, profile.banner);
}

// Re-syncs a signed-in user's identity from Discord on demand (the "Refresh
// Roles" action) without requiring a re-login. Mirrors the login callback:
// pulls the guild member via the bot, re-derives the highest staff role, and
// refreshes name + server avatar + join date. If the user has left the server,
// their staff role is cleared (identity kept). `inServer` is null when Discord
// isn't configured, in which case the stored record is returned unchanged.
export async function syncUserRolesFromDiscord(
  discordId: string,
): Promise<{ user: StaffUser; inServer: boolean | null }> {
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  const existing = await getStaffUserByDiscordId(discordId);

  if (!botToken || !guildId) {
    if (!existing) throw new Error("Discord is not configured.");
    return { user: existing, inServer: null };
  }

  const member = await fetchGuildMember(botToken, guildId, discordId);
  const bannerImage = await fetchStoredDiscordBanner(botToken, discordId).catch(
    () => existing?.bannerImage ?? null,
  );

  if (!member) {
    // Left the server (or never joined): clear the staff role, keep identity.
    const user = await upsertStaffUserFromDiscord({
      id: discordId,
      name: existing?.name ?? discordId,
      role: null,
      serverJoinDate: existing?.serverJoinDate ?? null,
      image: existing?.image ?? null,
      bannerImage,
    });
    await pruneAutoRosterMembership(discordId, []);
    return { user, inServer: false };
  }

  const name =
    member.nick?.trim() ||
    member.user.global_name?.trim() ||
    member.user.username;

  const user = await upsertStaffUserFromDiscord({
    id: discordId,
    name,
    role: deriveRoleFromIds(member.roles),
    serverJoinDate: member.joined_at ?? existing?.serverJoinDate ?? null,
    image: resolveUserAvatar({
      userId: discordId,
      userAvatar: member.user.avatar,
      guildId,
      memberAvatar: member.avatar,
    }),
    bannerImage,
  });
  await pruneAutoRosterMembership(discordId, member.roles);
  return { user, inServer: true };
}

const DISCORD_SYNC_STALE_MS = 5 * 60 * 1000;

// Background Discord sync for signed-in users. Throttled so AuthNav can call
// this on every page load without hammering the Discord API.
export async function maybeSyncUserRolesFromDiscord(
  user: StaffUser,
): Promise<{ user: StaffUser; synced: boolean; inServer: boolean | null }> {
  const lastUpdate = user.updatedAt ? Date.parse(user.updatedAt) : 0;
  const isStale =
    !lastUpdate || Date.now() - lastUpdate >= DISCORD_SYNC_STALE_MS;

  if (!isStale) {
    return { user, synced: false, inServer: null };
  }

  try {
    const result = await syncUserRolesFromDiscord(user.discordId);
    return { user: result.user, synced: true, inServer: result.inServer };
  } catch (error) {
    console.error("Background Discord sync failed:", error);
    return { user, synced: false, inServer: null };
  }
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

export type DisplayNameUser = Pick<StaffUser, "id" | "discordId" | "name">;

type DisplayNameUserRow = {
  id: number;
  discord_id: string;
  name: string;
};

export async function getDisplayUsersByUserIds(
  ids: number[],
): Promise<Map<number, DisplayNameUser>> {
  const uniqueIds = [
    ...new Set(ids.filter((id) => Number.isInteger(id) && id > 0)),
  ];
  if (uniqueIds.length === 0 || !isSupabaseConfigured()) return new Map();

  try {
    const { data, error } = await getSupabase()
      .from("users")
      .select("id, discord_id, name")
      .in("id", uniqueIds);

    if (error) throw error;

    const users = new Map<number, DisplayNameUser>();
    for (const row of (data ?? []) as DisplayNameUserRow[]) {
      users.set(row.id, {
        id: row.id,
        discordId: row.discord_id,
        name: row.name,
      });
    }
    return users;
  } catch (error) {
    console.error("getDisplayUsersByUserIds failed:", error);
    return new Map();
  }
}

export async function getDisplayNamesByUserIds(
  ids: number[],
): Promise<Map<number, string>> {
  const users = await getDisplayUsersByUserIds(ids);
  return new Map([...users].map(([id, user]) => [id, user.name]));
}

// Public-safe shape for the members directory. Never includes email or other
// sensitive columns.
export type MemberListItem = {
  discordId: string;
  name: string;
  image: string | null;
  role: string | null;
  roleColor: string | null;
  lastActive: string | null;
  serverJoinDate: string | null;
  hasBio: boolean;
  isClassified?: boolean;
  accoladeLabels?: string[];
};

type MemberListRow = Pick<
  StaffUserRow,
  "discord_id" | "name" | "image" | "role" | "last_active" | "server_join_date" | "bio"
>;

const MEMBER_LIST_COLUMNS =
  "discord_id, name, image, role, last_active, server_join_date, bio";

function rowToMember(row: MemberListRow): MemberListItem {
  return {
    discordId: row.discord_id,
    name: row.name,
    image: row.image,
    role: row.role,
    roleColor: null,
    lastActive: row.last_active,
    serverJoinDate: row.server_join_date,
    hasBio: Boolean(row.bio?.trim()),
  };
}

const MEMBER_LIST_LIMIT = 2000;

export async function listMembers(
  limit = MEMBER_LIST_LIMIT,
): Promise<MemberListItem[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const { data, error } = await getSupabase()
      .from("users")
      .select(MEMBER_LIST_COLUMNS)
      .eq("is_banned", false)
      .order("name", { ascending: true })
      .limit(limit);

    if (error) throw error;
    return ((data as MemberListRow[] | null) ?? []).map(rowToMember);
  } catch (error) {
    console.error("listMembers failed:", error);
    return [];
  }
}

export async function searchMembers(
  query: string,
  limit = MEMBER_LIST_LIMIT,
): Promise<MemberListItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return listMembers(limit);
  if (!isSupabaseConfigured()) return [];

  // Escape PostgREST `or` filter metacharacters so user input can't break out
  // of the ilike pattern (commas/parens are filter separators).
  const escaped = trimmed.replace(/[,()\\]/g, "\\$&");
  const pattern = `%${escaped}%`;

  try {
    const { data, error } = await getSupabase()
      .from("users")
      .select(MEMBER_LIST_COLUMNS)
      .eq("is_banned", false)
      .or(`name.ilike.${pattern},discord_id.ilike.${pattern}`)
      .order("name", { ascending: true })
      .limit(limit);

    if (error) throw error;
    return ((data as MemberListRow[] | null) ?? []).map(rowToMember);
  } catch (error) {
    console.error("searchMembers failed:", error);
    return [];
  }
}
