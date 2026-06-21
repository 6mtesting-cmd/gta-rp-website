import type { ProfilePageData } from "@/lib/profile-types";
import { ProfileBanner } from "@/components/profile/ProfileBanner";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { FollowButton } from "@/components/profile/FollowButton";
import { EditProfileButton } from "@/components/profile/EditProfileButton";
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
  const { profile, viewer } = data;
  const roleColor = profile.discord?.roleColor ?? null;
  const roleName = profile.discord?.roleName ?? null;
  const bio = previewBio(profile.bio);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <ProfileBanner banner={profile.bannerStyle} />

      <div className="px-5 pb-6 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="-mt-14 sm:-mt-16">
            <ProfileAvatar
              src={profile.effectiveAvatar}
              alt={profile.name}
              ringColor={roleColor}
              isOnline={profile.online.isOnline}
            />
          </div>

          <div className="ml-auto pt-4">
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
                className="inline-flex items-center rounded-xl bg-[#5865F2] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#4752C4]"
              >
                Sign in to follow
              </a>
            )}
          </div>
        </div>

        <div className="mt-4">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {profile.name}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            {roleName ? (
              <span
                className="inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium"
                style={
                  roleColor
                    ? ({
                        "--role-color": roleColor,
                        color: "var(--role-color)",
                        borderColor:
                          "color-mix(in srgb, var(--role-color) 33%, transparent)",
                        backgroundColor:
                          "color-mix(in srgb, var(--role-color) 8%, transparent)",
                      } as React.CSSProperties)
                    : undefined
                }
                suppressHydrationWarning
              >
                {roleName}
              </span>
            ) : (
              <span className="inline-flex rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs font-medium text-zinc-400">
                Member
              </span>
            )}
          </div>

          {bio ? (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400">
              {bio}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <span className="text-zinc-400">
              <span className="font-semibold text-white">
                {profile.stats.followers}
              </span>{" "}
              {profile.stats.followers === 1 ? "Follower" : "Followers"}
            </span>
            <span className="text-zinc-400">
              <span className="font-semibold text-white">
                {profile.stats.following}
              </span>{" "}
              Following
            </span>
            <span className="text-zinc-500">
              Joined {formatDate(profile.memberSince)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
