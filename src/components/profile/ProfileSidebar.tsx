import { ContentCard } from "@/components/layout/ContentCard";
import { ProfileBadges } from "@/components/profile/ProfileBadges";
import { formatDate } from "@/components/profile/format-date";
import type { ProfileData } from "@/lib/profile-types";

type ProfileSidebarProps = {
  profile: ProfileData;
};

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <dt className="text-sm text-zinc-500">{label}</dt>
      <dd className="text-right text-sm font-medium text-zinc-200">{value}</dd>
    </div>
  );
}

export function ProfileSidebar({ profile }: ProfileSidebarProps) {
  const { discord, badges } = profile;

  return (
    <div className="space-y-6">
      <ContentCard className="p-5 sm:p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-violet-400">
          Details
        </h2>
        <dl className="mt-3 divide-y divide-white/[0.06]">
          <InfoRow label="Role" value={discord?.roleName ?? "Member"} />
          <InfoRow label="Member since" value={formatDate(profile.memberSince)} />
          {discord?.joinedAt ? (
            <InfoRow label="Discord join" value={formatDate(discord.joinedAt)} />
          ) : null}
          <InfoRow label="Last active" value={profile.online.label} />
        </dl>
      </ContentCard>

      {badges.length > 0 ? (
        <ContentCard className="p-5 sm:p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-violet-400">
            Accolades
          </h2>
          <ProfileBadges badges={badges} className="mt-3" />
        </ContentCard>
      ) : null}
    </div>
  );
}
