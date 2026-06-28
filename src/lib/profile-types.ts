// Shared contract for the profile feature. The data layer/API produce these
// shapes; the page and components consume them. Keep this the single source of
// truth so server and client stay in sync.

import type {
  ProfileFrameDef,
  ProfileFrameId,
  ProfileThemeDef,
  ProfileThemeId,
} from "./profile-cosmetics";
import type { StaffRole } from "./roles";

import type { ProfileActivityItem } from "./profile-activity";
import type { ProfileCompleteness } from "./profile-completeness";
import type { ProfilePrivacy } from "./profile-privacy";
import type { ProfileRank } from "./profile-ranks";

export type { ProfileRank } from "./profile-ranks";

export type ProfileBadgeKind = "role" | "computed" | "manual" | "classified";

export type ProfileBadge = {
  label: string;
  kind: ProfileBadgeKind;
  color: string | null; // hex (#rrggbb) or null for a neutral badge
  role?: StaffRole; // highest synced staff role, when kind === "role"
  id?: number; // manual accolades only
};

export type ProfileApplicationSummary = {
  id: number;
  role: string;
  status: string; // ApplicationStatus
  createdAt: string;
};

// Minimal user info for follower/following lists.
export type ProfileUserCard = {
  discordId: string;
  name: string; // server nickname
  image: string | null;
  isClassified?: boolean;
};

export type OnlineStatus = {
  isOnline: boolean; // active within the last 5 minutes
  label: string; // "Online now" | "5m ago" | "2h ago" | "3d ago" | "Offline"
};

// Live data read from Discord on every profile open. null if unavailable
// (bot not configured, user not in guild, or Discord errored).
export type ProfileDiscordLive = {
  nickname: string | null;
  roleName: string | null;
  roleColor: string | null; // hex
  joinedAt: string | null; // guild join date (ISO)
  roleIds: string[];
  staffRank: ProfileRank | null;
  leoRank: ProfileRank | null;
  dojRank: ProfileRank | null;
  electedOfficial: ProfileRank | null;
  ogRank: ProfileRank | null;
  /** Present when the Discord user profile was loaded; omitted on fetch failure. */
  bannerImage?: string | null;
} | null;

// Banner render priority: custom image → Discord banner → custom color → role-color fallback.
// Always resolves to one of these (gradient color falls back to a default).
export type BannerStyle =
  | { type: "image"; url: string }
  | { type: "gradient"; color: string };

export function resolveProfileBannerStyle(input: {
  coverImage: string | null;
  bannerImage: string | null;
  coverColor: string | null;
  roleColor: string | null;
  defaultColor?: string;
}): BannerStyle {
  const defaultColor = input.defaultColor ?? "#7c3aed";

  if (input.coverImage) {
    return { type: "image", url: input.coverImage };
  }

  if (input.bannerImage) {
    return { type: "image", url: input.bannerImage };
  }

  if (input.coverColor) {
    return { type: "gradient", color: input.coverColor };
  }

  return {
    type: "gradient",
    color: input.roleColor ?? defaultColor,
  };
}

export type ProfileViewer = {
  isAuthenticated: boolean;
  isSelf: boolean;
  isFollowing: boolean;
  canViewApplications: boolean;
  canViewNotifications: boolean;
  canManageAccolades: boolean;
  canViewBio: boolean;
  canViewFollowers: boolean;
  canViewFollowing: boolean;
  canViewActivity: boolean;
  canViewOnlineStatus: boolean;
  grantorDiscordId: string | null;
  grantorRole: StaffRole | null;
  grantorIsWebmaster: boolean;
};

export type ProfileData = {
  discordId: string;
  name: string; // displayName, mirrors Discord nickname (locked)
  displayName: string; // redacted for classified viewers when applicable
  image: string | null; // Discord avatar, site-wide
  customImage: string | null; // optional sub-site override
  effectiveAvatar: string; // resolved avatar to show on the profile (never empty)
  bio: string | null;
  coverColor: string | null;
  coverImage: string | null;
  bannerImage: string | null;
  profileFrameId: ProfileFrameId | null;
  profileThemeId: ProfileThemeId | null;
  memberSince: string | null; // community join date (ISO)
  lastActive: string | null;
  discord: ProfileDiscordLive;
  staffRank: ProfileRank | null;
  leoRank: ProfileRank | null;
  dojRank: ProfileRank | null;
  electedOfficial: ProfileRank | null;
  ogRank: ProfileRank | null;
  isClassified: boolean;
  badges: ProfileBadge[];
  online: OnlineStatus;
  stats: { followers: number; following: number };
  bannerStyle: BannerStyle;
  frame: ProfileFrameDef;
  theme: ProfileThemeDef;
  unlockedFrames: ProfileFrameDef[];
  unlockedThemes: ProfileThemeDef[];
  privacy: ProfilePrivacy;
};

export type ProfilePageData = {
  profile: ProfileData;
  viewer: ProfileViewer;
  applications: ProfileApplicationSummary[] | null;
  followers: ProfileUserCard[];
  following: ProfileUserCard[];
  mutualFollowers: ProfileUserCard[];
  activity: ProfileActivityItem[];
  completeness: ProfileCompleteness | null;
  rosterCount: number;
};

// Fields a user may edit on their own profile.
export type EditableProfile = {
  bio?: string | null;
  coverColor?: string | null;
  coverImage?: string | null;
  customImage?: string | null;
  profileFrameId?: ProfileFrameId | null;
  profileThemeId?: ProfileThemeId | null;
  privacy?: ProfilePrivacy;
};
