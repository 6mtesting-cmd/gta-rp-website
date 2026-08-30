import { cache } from "react";
import { cookies } from "next/headers";

import type {
  ProfileApplicationSummary,
  ProfileDiscordLive,
  ProfilePageData,
  ProfileBadge,
} from "./profile-types";
import { resolveProfileBannerStyle } from "./profile-types";
import type { ProfileRank } from "./profile-ranks";
import { SESSION_COOKIE, verifySessionToken } from "./staff-auth";
import { hasVerifiedPermission } from "./permissions";
import {
  getStaffUserById,
  getStaffUserByDiscordId,
  ensureUserDiscordJoinDate,
  patchUserDiscordSync,
  getDisplayUsersByUserIds,
  type StaffUser,
} from "./staff-users";
import {
  discordAvatarUrl,
  fetchDiscordUserById,
  fetchGuildMember,
  resolveUserBanner,
  type DiscordGuildMember,
} from "./discord-oauth";
import {
  fetchDiscordGuildRolesLive,
  type DiscordGuildRole,
} from "./discord-guild-roles";
import { roleColorHex } from "./discord-roster";
import { computeBadges, resolveDiscordJoinDate } from "./badges";
import { ensureDirectoryUserFromDiscord } from "./directory-users";
import { resolveDisplayName } from "./classified-display";
import {
  enrichProfileUserCards,
  isClassifiedInDirectory,
  resolveClassifiedDisplayName,
} from "./classified-members";
import { getGuildDirectory } from "./guild-directory";
import {
  getUnlockedFrames,
  getUnlockedThemes,
  resolveEquippedFrame,
  resolveEquippedTheme,
  type ProfileCosmeticContext,
  type ProfileFrameId,
  type ProfileThemeId,
} from "./profile-cosmetics";
import { listRosterMembershipsForDiscordId } from "./rosters-store";
import {
  resolveProfileDojRank,
  resolveProfileElectedOfficial,
  resolveProfileLeoRank,
  resolveProfileOgRank,
  resolveProfileStaffRank,
  storedStaffRank,
} from "./profile-ranks";
import { deriveRoleFromIds } from "./roles";
import { canManageProfileAccolades } from "./accolades-auth";
import { listProfileAccolades } from "./accolades-store";
import {
  CLASSIFIED_ACCOLADE_LABEL,
  hasClassifiedDiscordRole,
  isRedactedAccolade,
} from "./manual-accolades";
import { onlineStatus } from "./online";
import { listApplicationsByUserId } from "./profile-store";
import {
  countFollowers,
  countFollowing,
  isFollowing,
  listFollowers,
  listFollowing,
  listMutualFollowers,
} from "./follows-store";
import { listProfileActivity } from "./profile-activity";
import { canViewProfileSection } from "./profile-privacy";

const DEFAULT_BANNER_COLOR = "#7c3aed";

type GuildRole = DiscordGuildRole;

async function resolveViewer(): Promise<StaffUser | null> {
  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload) return null;

    const user = await getStaffUserById(payload.userId);
    if (!user || user.discordId !== payload.discordId) return null;
    return user;
  } catch {
    return null;
  }
}

async function fetchGuildRoles(
  botToken: string,
  guildId: string,
): Promise<GuildRole[]> {
  void botToken;
  void guildId;
  return fetchDiscordGuildRolesLive();
}

// Live Discord read for the profile. Never throws: any failure (bot not
// configured, user not a member, Discord error) resolves to null so the page
// still renders from stored data.
async function loadDiscordLive(discordId: string): Promise<ProfileDiscordLive> {
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!botToken || !guildId) return null;

  try {
    const [member, discordUser] = await Promise.all([
      fetchGuildMember(botToken, guildId, discordId),
      fetchDiscordUserById(botToken, discordId).catch(() => null),
    ]);
    if (!member) return null;

    // Role list is optional — a roles API failure must not hide join date / rank.
    let roles: GuildRole[] = [];
    try {
      roles = await fetchGuildRoles(botToken, guildId);
    } catch {
      roles = [];
    }

    const top = highestMatchingRole(member, roles);
    const staffRank = resolveProfileStaffRank(member.roles, roles, null);
    const leoRank = resolveProfileLeoRank(member.roles, roles);
    const dojRank = resolveProfileDojRank(member.roles, roles);
    const electedOfficial = resolveProfileElectedOfficial(member.roles, roles);
    const ogRank = resolveProfileOgRank(member.roles, roles);

    const live: NonNullable<ProfileDiscordLive> = {
      nickname: member.nick,
      roleName: top?.name ?? null,
      roleColor: top ? roleColorHex(top.color) : null,
      joinedAt: member.joined_at,
      roleIds: member.roles,
      staffRank,
      leoRank,
      dojRank,
      electedOfficial,
      ogRank,
    };

    if (discordUser) {
      live.bannerImage = resolveUserBanner(discordId, discordUser.banner);
    }

    return live;
  } catch {
    return null;
  }
}

// The member's matching role with the highest guild position (their top role).
function highestMatchingRole(
  member: DiscordGuildMember,
  roles: GuildRole[],
): GuildRole | null {
  const memberRoleIds = new Set(member.roles);
  const matched = roles
    .filter((role) => memberRoleIds.has(role.id))
    .sort((a, b) => b.position - a.position);

  return matched[0] ?? null;
}

function buildCosmeticContext(input: {
  role: ReturnType<typeof deriveRoleFromIds>;
  badges: ProfileBadge[];
  staffRank: ProfileRank | null;
  leoRank: ProfileRank | null;
  dojRank: ProfileRank | null;
  electedOfficial: ProfileRank | null;
  ogRank: ProfileRank | null;
  discordJoinedAt: string | null;
  rosterSlugs: string[];
}): ProfileCosmeticContext {
  return {
    role: input.role,
    badges: input.badges,
    staffRank: input.staffRank,
    leoRank: input.leoRank,
    dojRank: input.dojRank,
    electedOfficial: input.electedOfficial,
    ogRank: input.ogRank,
    discordJoinedAt: input.discordJoinedAt,
    rosterSlugs: input.rosterSlugs,
  };
}

export async function loadProfileCosmeticContextForUser(
  discordId: string,
  userId: number,
): Promise<ProfileCosmeticContext | null> {
  const target = await getStaffUserByDiscordId(discordId);
  if (!target || target.id !== userId) return null;

  const [discordLive, manualAccolades, rosters] = await Promise.all([
    loadDiscordLive(discordId),
    listProfileAccolades(userId),
    listRosterMembershipsForDiscordId(discordId),
  ]);

  const badgeRole =
    discordLive !== null ? deriveRoleFromIds(discordLive.roleIds) : target.role;
  const discordJoinedAt = resolveDiscordJoinDate(
    discordLive?.joinedAt,
    target.serverJoinDate,
  );

  const badges: ProfileBadge[] = [
    ...computeBadges({ role: badgeRole, discordJoinedAt }),
    ...manualAccolades.map((accolade) => ({
      id: accolade.id,
      label: accolade.label,
      kind: isRedactedAccolade(accolade.label)
        ? ("classified" as const)
        : ("manual" as const),
      color: null,
    })),
  ];

  if (
    hasClassifiedDiscordRole(discordLive?.roleIds) &&
    !badges.some(
      (badge) =>
        badge.kind === "classified" || badge.label === CLASSIFIED_ACCOLADE_LABEL,
    )
  ) {
    badges.push({
      label: CLASSIFIED_ACCOLADE_LABEL,
      kind: "classified",
      color: null,
    });
  }

  return buildCosmeticContext({
    role: badgeRole,
    badges,
    staffRank: discordLive?.staffRank ?? storedStaffRank(badgeRole),
    leoRank: discordLive?.leoRank ?? null,
    dojRank: discordLive?.dojRank ?? null,
    electedOfficial: discordLive?.electedOfficial ?? null,
    ogRank: discordLive?.ogRank ?? null,
    discordJoinedAt,
    rosterSlugs: rosters.map((roster) => roster.slug),
  });
}

// Wrapped in React cache() so generateMetadata and the page render share one
// result per request instead of doubling the Discord/DB work.
export const loadProfilePageData = cache(async function loadProfilePageData(
  discordId: string,
): Promise<ProfilePageData | null> {
  const viewer = await resolveViewer();

  let target = await getStaffUserByDiscordId(discordId);
  if (!target) {
    target = await ensureDirectoryUserFromDiscord(discordId);
  }
  if (!target) return null;

  const [
    discordLive,
    applications,
    followersCount,
    followingCount,
    viewerIsFollowing,
    followers,
    following,
    manualAccolades,
    guildDirectory,
    rosterMemberships,
  ] = await Promise.all([
    loadDiscordLive(discordId),
    listApplicationsByUserId(target.id),
    countFollowers(target.id),
    countFollowing(target.id),
    viewer ? isFollowing(viewer.id, target.id) : Promise.resolve(false),
    listFollowers(target.id),
    listFollowing(target.id),
    listProfileAccolades(target.id),
    getGuildDirectory(),
    listRosterMembershipsForDiscordId(discordId),
  ]);

  const badgeRole =
    discordLive !== null
      ? deriveRoleFromIds(discordLive.roleIds)
      : target.role;
  const staffRank =
    discordLive?.staffRank ?? storedStaffRank(badgeRole);
  const leoRank = discordLive?.leoRank ?? null;
  const dojRank = discordLive?.dojRank ?? null;
  const electedOfficial = discordLive?.electedOfficial ?? null;
  const ogRank = discordLive?.ogRank ?? null;

  let discordJoinedAt = resolveDiscordJoinDate(
    discordLive?.joinedAt,
    target.serverJoinDate,
  );
  if (!discordJoinedAt) {
    discordJoinedAt = await ensureUserDiscordJoinDate(discordId, null);
  }

  const grantorUsers = await getDisplayUsersByUserIds(
    manualAccolades
      .map((accolade) => accolade.grantedBy)
      .filter((id): id is number => id != null),
  );
  const grantorNames = new Map<number, string>();
  await Promise.all(
    [...grantorUsers.values()].map(async (grantor) => {
      const display = await resolveClassifiedDisplayName(
        grantor,
        guildDirectory,
        viewer?.discordId ?? null,
      );
      grantorNames.set(grantor.id, display.name);
    }),
  );

  const badges: ProfileBadge[] = [
    ...computeBadges({
      role: badgeRole,
      discordJoinedAt,
    }),
    ...manualAccolades.map((accolade) => ({
      id: accolade.id,
      label: accolade.label,
      kind: isRedactedAccolade(accolade.label)
        ? ("classified" as const)
        : ("manual" as const),
      color: null,
      grantedByName: accolade.grantedBy
        ? (grantorNames.get(accolade.grantedBy) ?? null)
        : null,
      grantedAt: accolade.createdAt,
    })),
  ];

  const hasClassifiedBadge = badges.some(
    (badge) =>
      badge.kind === "classified" ||
      badge.label === CLASSIFIED_ACCOLADE_LABEL,
  );
  if (hasClassifiedDiscordRole(discordLive?.roleIds) && !hasClassifiedBadge) {
    badges.push({
      label: CLASSIFIED_ACCOLADE_LABEL,
      kind: "classified",
      color: null,
    });
  }

  const isClassified =
    badges.some((badge) => badge.kind === "classified") ||
    isClassifiedInDirectory(discordId, guildDirectory);

  if (discordLive) {
    const liveRole = deriveRoleFromIds(discordLive.roleIds);
    const syncedJoinDate = resolveDiscordJoinDate(
      discordLive.joinedAt,
      target.serverJoinDate,
    );
    const bannerChanged =
      "bannerImage" in discordLive &&
      discordLive.bannerImage !== target.bannerImage;
    if (
      liveRole !== target.role ||
      syncedJoinDate !== target.serverJoinDate ||
      bannerChanged
    ) {
      void patchUserDiscordSync(target.discordId, {
        role: liveRole,
        serverJoinDate: syncedJoinDate,
        ...("bannerImage" in discordLive
          ? { bannerImage: discordLive.bannerImage ?? null }
          : {}),
      }).catch(() => {});
    }
  } else if (!target.serverJoinDate && discordJoinedAt) {
    void patchUserDiscordSync(target.discordId, {
      role: target.role,
      serverJoinDate: discordJoinedAt,
    }).catch(() => {});
  }

  const online = onlineStatus(target.lastActive);

  const effectiveAvatar =
    target.customImage || target.image || discordAvatarUrl(discordId, null);

  const syncedBannerImage =
    discordLive && "bannerImage" in discordLive
      ? (discordLive.bannerImage ?? null)
      : target.bannerImage;
  const bannerStyle = resolveProfileBannerStyle({
    coverImage: target.coverImage,
    bannerImage: syncedBannerImage,
    coverColor: target.coverColor,
    roleColor: discordLive?.roleColor ?? null,
    defaultColor: DEFAULT_BANNER_COLOR,
  });

  const isSelf = viewer?.discordId === discordId;
  const isAuthenticated = !!viewer;
  const privacy = target.privacy;
  const canViewBio = canViewProfileSection(privacy, "showBio", !!isSelf);
  const canViewFollowers = canViewProfileSection(
    privacy,
    "showFollowers",
    !!isSelf,
  );
  const canViewFollowing = canViewProfileSection(
    privacy,
    "showFollowing",
    !!isSelf,
  );
  const canViewActivity = canViewProfileSection(
    privacy,
    "showActivity",
    !!isSelf,
  );
  const canViewOnlineStatus = canViewProfileSection(
    privacy,
    "showOnlineStatus",
    !!isSelf,
  );

  const [activity, mutualFollowersRaw] = await Promise.all([
    canViewActivity || isSelf
      ? listProfileActivity({ userId: target.id, discordId })
      : Promise.resolve([]),
    viewer && !isSelf
      ? listMutualFollowers(viewer.id, target.id)
      : Promise.resolve([]),
  ]);
  const viewerIsStaff = viewer
    ? await hasVerifiedPermission(viewer, "applications.review")
    : false;
  const canViewApplications = isSelf || viewerIsStaff;
  const canViewNotifications = isSelf;
  const canManageAccolades = viewer
    ? canManageProfileAccolades(viewer.role, viewer.isWebmaster)
    : false;
  const grantorDiscordId =
    canManageAccolades && viewer ? viewer.discordId : null;
  const grantorRole = canManageAccolades && viewer ? viewer.role : null;
  const grantorIsWebmaster = Boolean(canManageAccolades && viewer?.isWebmaster);

  const name = discordLive?.nickname ?? target.name;
  const displayName = resolveDisplayName(
    name,
    isClassified,
    discordId,
    viewer?.discordId ?? null,
    { revealToSelf: true },
  );

  const permittedApplications: ProfileApplicationSummary[] | null =
    canViewApplications ? applications : null;

  const followersList = canViewFollowers
    ? enrichProfileUserCards(followers, guildDirectory)
    : [];
  const followingList = canViewFollowing
    ? enrichProfileUserCards(following, guildDirectory)
    : [];
  const mutualFollowers = enrichProfileUserCards(
    mutualFollowersRaw,
    guildDirectory,
  );

  const cosmeticContext = buildCosmeticContext({
    role: badgeRole,
    badges,
    staffRank,
    leoRank,
    dojRank,
    electedOfficial,
    ogRank,
    discordJoinedAt,
    rosterSlugs: rosterMemberships.map((roster) => roster.slug),
  });

  const frame = resolveEquippedFrame(target.profileFrameId, cosmeticContext);
  const theme = resolveEquippedTheme(target.profileThemeId, cosmeticContext);
  const unlockedFrames = getUnlockedFrames(cosmeticContext);
  const unlockedThemes = getUnlockedThemes(cosmeticContext);

  const profileForDisplay = {
    discordId: target.discordId,
    name,
    displayName,
    image: target.image,
    customImage: target.customImage,
    effectiveAvatar,
    bio: canViewBio ? target.bio : null,
    coverColor: target.coverColor,
    coverImage: target.coverImage,
    bannerImage: syncedBannerImage,
    profileFrameId: (target.profileFrameId as ProfileFrameId | null) ?? null,
    profileThemeId: (target.profileThemeId as ProfileThemeId | null) ?? null,
    memberSince: target.memberSince,
    lastActive: target.lastActive,
    discord: discordLive,
    staffRank,
    leoRank,
    dojRank,
    electedOfficial,
    ogRank,
    isClassified,
    badges,
    online: canViewOnlineStatus
      ? online
      : { isOnline: false, label: "Hidden" },
    stats: {
      followers: canViewFollowers ? followersCount : 0,
      following: canViewFollowing ? followingCount : 0,
    },
    bannerStyle,
    frame,
    theme,
    unlockedFrames,
    unlockedThemes,
    privacy,
  };

  return {
    profile: profileForDisplay,
    viewer: {
      isAuthenticated,
      isSelf: !!isSelf,
      isFollowing: viewerIsFollowing,
      canViewApplications,
      canViewNotifications,
      canManageAccolades,
      canViewBio,
      canViewFollowers,
      canViewFollowing,
      canViewActivity,
      canViewOnlineStatus,
      grantorDiscordId,
      grantorRole,
      grantorIsWebmaster,
    },
    applications: permittedApplications,
    followers: followersList,
    following: followingList,
    mutualFollowers,
    activity: canViewActivity ? activity : [],
  };
});
