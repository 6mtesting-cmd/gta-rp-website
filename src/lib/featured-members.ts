import { ensureDirectoryUserFromDiscord } from "./directory-users";
import { REDACTED_DISPLAY_NAME } from "./classified-display";
import { isClassifiedInDirectory } from "./classified-members";
import { discordAvatarUrl } from "./discord-oauth";
import { getGuildDirectory, type GuildDirectoryEntry } from "./guild-directory";
import { listProfileAccolades } from "./accolades-store";
import { isRedactedAccolade } from "./manual-accolades";
import { formatRoleDisplay } from "./roles";
import {
  getStaffUserByDiscordId,
  getStaffUserById,
  type StaffUser,
} from "./staff-users";

export type FeaturedMember = {
  discordId: string;
  name: string;
  bio: string | null;
  avatarUrl: string;
  role: string | null;
  profileHref: string;
};

type FeaturedMemberRef =
  | { kind: "discord"; id: string }
  | { kind: "internal"; id: number };

const DISCORD_SNOWFLAKE_PATTERN = /^\d{17,20}$/;
const REDACTED_FEATURED_AVATAR_URL =
  "https://cdn.discordapp.com/embed/avatars/0.png";

/** Accepts Discord user IDs (preferred) or legacy internal profile user IDs. */
export function parseFeaturedMemberRefs(raw: string): FeaturedMemberRef[] {
  const refs: FeaturedMemberRef[] = [];

  for (const part of raw.split(/[,\s]+/)) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    if (DISCORD_SNOWFLAKE_PATTERN.test(trimmed)) {
      refs.push({ kind: "discord", id: trimmed });
      continue;
    }

    const internalId = Number.parseInt(trimmed, 10);
    if (
      Number.isInteger(internalId) &&
      internalId > 0 &&
      internalId < 1_000_000
    ) {
      refs.push({ kind: "internal", id: internalId });
    }
  }

  return refs;
}

/** @deprecated Use parseFeaturedMemberRefs — kept for any external callers. */
export function parseFeaturedMemberIds(raw: string): number[] {
  return parseFeaturedMemberRefs(raw)
    .filter((ref): ref is { kind: "internal"; id: number } => ref.kind === "internal")
    .map((ref) => ref.id);
}

type GuildDirectory = Map<string, GuildDirectoryEntry>;

function toRedactedFeaturedMember(discordId: string): FeaturedMember {
  return {
    discordId,
    name: REDACTED_DISPLAY_NAME,
    bio: null,
    avatarUrl: REDACTED_FEATURED_AVATAR_URL,
    role: null,
    profileHref: `/profile/${discordId}`,
  };
}

async function isClassifiedFeaturedUser(
  user: StaffUser,
  guildDirectory: GuildDirectory,
): Promise<boolean> {
  if (isClassifiedInDirectory(user.discordId, guildDirectory)) return true;

  const accolades = await listProfileAccolades(user.id);
  return accolades.some((accolade) => isRedactedAccolade(accolade.label));
}

async function toFeaturedMember(
  user: StaffUser,
  guildDirectory: GuildDirectory,
): Promise<FeaturedMember> {
  if (await isClassifiedFeaturedUser(user, guildDirectory)) {
    return toRedactedFeaturedMember(user.discordId);
  }

  return {
    discordId: user.discordId,
    name: user.name,
    bio: user.bio,
    avatarUrl:
      user.customImage ??
      user.image ??
      discordAvatarUrl(user.discordId, null),
    role: user.role ? formatRoleDisplay(user.role) : null,
    profileHref: `/profile/${user.discordId}`,
  };
}

async function resolveFeaturedMember(
  ref: FeaturedMemberRef,
  guildDirectory: GuildDirectory,
): Promise<FeaturedMember | null> {
  if (ref.kind === "internal") {
    const user = await getStaffUserById(ref.id);
    if (!user || user.isBanned) return null;
    return toFeaturedMember(user, guildDirectory);
  }

  let user = await getStaffUserByDiscordId(ref.id);
  if (!user) {
    user = await ensureDirectoryUserFromDiscord(ref.id);
  }

  if (user) {
    if (user.isBanned) return null;
    return toFeaturedMember(user, guildDirectory);
  }

  const directoryEntry = guildDirectory.get(ref.id);
  if (!directoryEntry) return null;
  if (directoryEntry.isClassified) {
    return toRedactedFeaturedMember(ref.id);
  }

  return {
    discordId: ref.id,
    name: directoryEntry.name,
    bio: null,
    avatarUrl: directoryEntry.image ?? discordAvatarUrl(ref.id, null),
    role: null,
    profileHref: `/profile/${ref.id}`,
  };
}

export async function loadFeaturedMembers(
  rawIds: string,
  limit = 3,
): Promise<FeaturedMember[]> {
  const refs = parseFeaturedMemberRefs(rawIds).slice(0, limit);
  if (refs.length === 0) return [];

  const guildDirectory = await getGuildDirectory();
  const members = await Promise.all(
    refs.map((ref) => resolveFeaturedMember(ref, guildDirectory)),
  );

  return members.filter(
    (member): member is FeaturedMember => member !== null,
  );
}
