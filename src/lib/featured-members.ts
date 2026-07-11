import { discordAvatarUrl } from "./discord-oauth";
import { getStaffUserById } from "./staff-users";

export type FeaturedMember = {
  id: number;
  name: string;
  bio: string | null;
  avatarUrl: string;
  role: string | null;
  profileHref: string;
};

export function parseFeaturedMemberIds(raw: string): number[] {
  return raw
    .split(/[,\s]+/)
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((id) => Number.isInteger(id) && id > 0);
}

export async function loadFeaturedMembers(
  rawIds: string,
  limit = 3,
): Promise<FeaturedMember[]> {
  const ids = parseFeaturedMemberIds(rawIds).slice(0, limit);
  if (ids.length === 0) return [];

  const members = await Promise.all(ids.map((id) => getStaffUserById(id)));
  return members
    .filter((member): member is NonNullable<typeof member> => {
      return Boolean(member && !member.isBanned);
    })
    .map((member) => ({
      id: member.id,
      name: member.name,
      bio: member.bio,
      avatarUrl:
        member.customImage ??
        member.image ??
        discordAvatarUrl(member.discordId, null),
      role: member.role,
      profileHref: `/profile/${member.discordId}`,
    }));
}
