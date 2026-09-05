import { ensureDirectoryUserFromDiscord } from "./directory-users";
import { attachPublicAccoladeLabels } from "./accolades-store";
import { discordAvatarUrl } from "./discord-oauth";
import { getGuildDirectory } from "./guild-directory";
import { canViewProfileSection } from "./profile-privacy";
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
  accoladeLabels?: string[];
};

type FeaturedMemberRef =
  | { kind: "discord"; id: string }
  | { kind: "internal"; id: number };

const DISCORD_SNOWFLAKE_PATTERN = /^\d{17,20}$/;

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

function toFeaturedMember(user: StaffUser): FeaturedMember {
  return {
    discordId: user.discordId,
    name: user.name,
    bio: canViewProfileSection(user.privacy, "showBio", false) ? user.bio : null,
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
  guildDirectory: Map<
    string,
    { name: string; image: string | null }
  >,
): Promise<FeaturedMember | null> {
  if (ref.kind === "internal") {
    const user = await getStaffUserById(ref.id);
    if (!user || user.isBanned) return null;
    return toFeaturedMember(user);
  }

  let user = await getStaffUserByDiscordId(ref.id);
  if (!user) {
    user = await ensureDirectoryUserFromDiscord(ref.id);
  }

  if (user) {
    if (user.isBanned) return null;
    return toFeaturedMember(user);
  }

  const directoryEntry = guildDirectory.get(ref.id);
  if (!directoryEntry) return null;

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

  try {
    const guildDirectory = await getGuildDirectory();
    const resolved = (
      await Promise.all(refs.map((ref) => resolveFeaturedMember(ref, guildDirectory)))
    ).filter((member): member is FeaturedMember => member !== null);

    return attachPublicAccoladeLabels(resolved);
  } catch (error) {
    console.error("loadFeaturedMembers failed:", error);
    return [];
  }
}
