import type { ProfileData } from "./profile-types";

export type ProfileCompletenessItem = {
  id: string;
  label: string;
  done: boolean;
  hint: string;
};

export type ProfileCompleteness = {
  completed: number;
  total: number;
  percent: number;
  items: ProfileCompletenessItem[];
};

export function computeProfileCompleteness(input: {
  profile: Pick<
    ProfileData,
    | "bio"
    | "coverColor"
    | "coverImage"
    | "bannerImage"
    | "customImage"
    | "image"
    | "profileFrameId"
    | "profileThemeId"
  >;
  rosterCount: number;
}): ProfileCompleteness {
  const { profile, rosterCount } = input;
  const hasBanner = Boolean(
    profile.coverImage || profile.bannerImage || profile.coverColor,
  );
  const hasCustomAvatar = Boolean(profile.customImage);
  const hasCosmetics = Boolean(
    (profile.profileFrameId && profile.profileFrameId !== "none") ||
      (profile.profileThemeId && profile.profileThemeId !== "classic"),
  );

  const items: ProfileCompletenessItem[] = [
    {
      id: "bio",
      label: "Write a bio",
      done: Boolean(profile.bio?.trim()),
      hint: "Tell the community a little about yourself.",
    },
    {
      id: "banner",
      label: "Add a banner",
      done: hasBanner,
      hint: "Upload a banner or pick a cover color.",
    },
    {
      id: "avatar",
      label: "Customize your photo",
      done: hasCustomAvatar,
      hint: "Upload a profile photo or keep your Discord avatar.",
    },
    {
      id: "roster",
      label: "Join a roster",
      done: rosterCount > 0,
      hint: "Staff and department rosters show up on your profile.",
    },
    {
      id: "cosmetics",
      label: "Equip a frame or theme",
      done: hasCosmetics,
      hint: "Unlock cosmetics through roles, rosters, and milestones.",
    },
  ];

  const completed = items.filter((item) => item.done).length;
  const total = items.length;

  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
    items,
  };
}
