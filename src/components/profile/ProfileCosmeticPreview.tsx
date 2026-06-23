import { ProfileAvatarWithFrame } from "@/components/profile/ProfileAvatarWithFrame";
import { ProfileBanner } from "@/components/profile/ProfileBanner";
import { profileRankRingColor } from "@/components/profile/ProfileRankPills";
import {
  ProfileThemeCard,
  ProfileThemeOverlay,
} from "@/components/profile/ProfileThemeEffects";
import type { ProfileFrameId, ProfileThemeId } from "@/lib/profile-cosmetics";
import type { BannerStyle, ProfileData } from "@/lib/profile-types";
import { resolveProfileBannerStyle } from "@/lib/profile-types";

const DEFAULT_BANNER_COLOR = "#7c3aed";

type ProfileCosmeticPreviewProps = {
  profile: ProfileData;
  frameId: ProfileFrameId;
  themeId: ProfileThemeId;
  avatarSrc: string;
  bannerPreviewUrl: string | null;
  coverColor: string;
};

function previewBannerStyle(
  profile: ProfileData,
  bannerPreviewUrl: string | null,
  coverColor: string,
): BannerStyle {
  return resolveProfileBannerStyle({
    coverImage: bannerPreviewUrl,
    bannerImage: bannerPreviewUrl ? null : profile.bannerImage,
    coverColor: coverColor.trim() || profile.coverColor,
    roleColor: profile.discord?.roleColor ?? null,
    defaultColor: DEFAULT_BANNER_COLOR,
  });
}

export function ProfileCosmeticPreview({
  profile,
  frameId,
  themeId,
  avatarSrc,
  bannerPreviewUrl,
  coverColor,
}: ProfileCosmeticPreviewProps) {
  const ringColor = profileRankRingColor(
    profile.staffRank,
    profile.leoRank,
    profile.dojRank,
    profile.discord?.roleColor ?? null,
  );
  const banner = previewBannerStyle(profile, bannerPreviewUrl, coverColor);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-background">
      <ProfileThemeCard themeId={themeId}>
        <div className="relative isolate">
          <ProfileBanner banner={banner} className="h-32 sm:h-36 rounded-none" />
          <ProfileThemeOverlay themeId={themeId} />
        </div>

        <div className="px-4 pb-4">
          <div className="-mt-10">
            <ProfileAvatarWithFrame
              src={avatarSrc}
              alt={profile.displayName}
              ringColor={ringColor}
              isOnline={profile.online.isOnline}
              frameId={frameId}
              size={80}
            />
          </div>
          <p className="mt-3 truncate text-sm font-semibold text-white">
            {profile.displayName}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Live preview — save to apply to your profile
          </p>
        </div>
      </ProfileThemeCard>
    </div>
  );
}
