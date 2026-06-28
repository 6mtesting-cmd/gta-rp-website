import type { ProfilePageData } from "@/lib/profile-types";
import { RoleColorCardBorder } from "@/components/RoleColorCardBorder";
import { ProfileAvatarWithFrame } from "@/components/profile/ProfileAvatarWithFrame";
import { ProfileBanner } from "@/components/profile/ProfileBanner";
import {
  ProfileThemeCard,
  ProfileThemePanel,
} from "@/components/profile/ProfileThemeEffects";
import { FollowButton } from "@/components/profile/FollowButton";
import { EditProfileButton } from "@/components/profile/EditProfileButton";
import { ProfileClassifiedCard } from "@/components/profile/ProfileClassifiedCard";
import { ProfileMutualFollowers } from "@/components/profile/ProfileMutualFollowers";
import { ShareProfileButton } from "@/components/profile/ShareProfileButton";
import { RedactedName } from "@/components/profile/RedactedName";
import {
  ProfileRankPills,
  profileRankRingColor,
} from "@/components/profile/ProfileRankPills";
import { formatDate } from "@/components/profile/format-date";

type ProfileHeaderProps = {
  data: ProfilePageData;
};

function previewBio(bio: string | null): string | null {
  if (!bio) return null;
  const trimmed = bio.trim();
  if (trimmed.length <= 160) return trimmed;
  return `${trimmed.slice(0, 160).trimEnd()}…`;
}

export function ProfileHeader({ data }: ProfileHeaderProps) {
  const { profile, viewer, mutualFollowers } = data;
  const activeThemeId = profile.profileThemeId ?? profile.theme.id;
  const ringColor = profileRankRingColor(
    profile.staffRank,
    profile.leoRank,
    profile.dojRank,
    profile.discord?.roleColor ?? null,
  );
  const bio = previewBio(profile.bio);

  return (
    <RoleColorCardBorder
      color={ringColor}
      radiusClass="rounded-2xl"
      className="overflow-hidden"
      innerClassName="overflow-visible"
    >
      <ProfileThemeCard>
        <div className="relative z-0">
          <ProfileBanner banner={profile.bannerStyle} />
        </div>

        <ProfileThemePanel themeId={activeThemeId} className="px-4 pb-6 pt-0 sm:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-x-4 sm:gap-y-3">
            <div className="relative z-10 -mt-12 self-start sm:-mt-16">
              <ProfileAvatarWithFrame
                src={profile.effectiveAvatar}
                alt={profile.displayName}
                ringColor={ringColor}
                isOnline={profile.online.isOnline}
                frameId={profile.frame.id}
              />
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto sm:justify-end sm:pt-4">
            <ShareProfileButton discordId={profile.discordId} />
            {profile.isClassified ? (
              <ProfileClassifiedCard
                compact
                avatarSrc={profile.effectiveAvatar}
                avatarAlt={profile.displayName}
              />
            ) : null}
            {viewer.isSelf ? (
              <EditProfileButton profile={profile} />
            ) : viewer.isAuthenticated ? (
              <FollowButton
                discordId={profile.discordId}
                initialFollowing={viewer.isFollowing}
                initialCount={profile.stats.followers}
              />
            ) : (
              <a
                href={`/api/auth/discord?returnTo=/profile/${profile.discordId}`}
                className="inline-flex shrink-0 items-center rounded-xl bg-[#5865F2] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#4752C4]"
              >
                Sign in to follow
              </a>
            )}
            </div>
          </div>

          <div className="mt-4">
          <h1 className="text-2xl font-bold tracking-tight">
            <RedactedName
              name={profile.displayName}
              className="text-2xl font-bold tracking-tight text-white"
            />
          </h1>

          <div className="mt-2">
            <ProfileRankPills
              staffRank={profile.staffRank}
              leoRank={profile.leoRank}
              dojRank={profile.dojRank}
              electedOfficial={profile.electedOfficial}
              ogRank={profile.ogRank}
            />
          </div>

          {bio ? (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400">
              {bio}
            </p>
          ) : null}

          {!viewer.isSelf && viewer.isAuthenticated ? (
            <ProfileMutualFollowers users={mutualFollowers} />
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            {viewer.canViewFollowers ? (
              <span className="text-zinc-400">
                <span className="font-semibold text-white">
                  {profile.stats.followers}
                </span>{" "}
                {profile.stats.followers === 1 ? "Follower" : "Followers"}
              </span>
            ) : (
              <span className="text-zinc-500">Followers hidden</span>
            )}
            {viewer.canViewFollowing ? (
              <span className="text-zinc-400">
                <span className="font-semibold text-white">
                  {profile.stats.following}
                </span>{" "}
                Following
              </span>
            ) : (
              <span className="text-zinc-500">Following hidden</span>
            )}
            <span className="text-zinc-500">
              Joined {formatDate(profile.memberSince)}
            </span>
          </div>
          </div>
        </ProfileThemePanel>
      </ProfileThemeCard>
    </RoleColorCardBorder>
  );
}
