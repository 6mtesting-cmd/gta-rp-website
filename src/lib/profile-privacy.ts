export type ProfilePrivacy = {
  showBio: boolean;
  showFollowers: boolean;
  showFollowing: boolean;
  showActivity: boolean;
  showOnlineStatus: boolean;
};

export const DEFAULT_PROFILE_PRIVACY: ProfilePrivacy = {
  showBio: true,
  showFollowers: true,
  showFollowing: true,
  showActivity: true,
  showOnlineStatus: true,
};

export function parseProfilePrivacy(raw: unknown): ProfilePrivacy {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_PROFILE_PRIVACY };
  }

  const value = raw as Record<string, unknown>;
  return {
    showBio: value.showBio !== false,
    showFollowers: value.showFollowers !== false,
    showFollowing: value.showFollowing !== false,
    showActivity: value.showActivity !== false,
    showOnlineStatus: value.showOnlineStatus !== false,
  };
}

export function canViewProfileSection(
  privacy: ProfilePrivacy,
  section: keyof ProfilePrivacy,
  isSelf: boolean,
): boolean {
  if (isSelf) return true;
  return privacy[section];
}
