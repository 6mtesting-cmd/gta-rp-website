import type { CSSProperties } from "react";

import { ContentCard } from "@/components/layout/ContentCard";
import { ProfileAccoladesSection } from "@/components/profile/ProfileAccoladesSection";
import { ProfileCompleteness } from "@/components/profile/ProfileCompleteness";
import { formatDate } from "@/components/profile/format-date";
import type { StaffRole } from "@/lib/roles";
import type { ProfileCompleteness as ProfileCompletenessData } from "@/lib/profile-completeness";
import type { ProfileData } from "@/lib/profile-types";

type ProfileSidebarProps = {
  profile: ProfileData;
  canManageAccolades: boolean;
  grantorDiscordId: string | null;
  grantorRole: StaffRole | null;
  grantorIsWebmaster: boolean;
  completeness: ProfileCompletenessData | null;
  canViewOnlineStatus: boolean;
};

function rankTextStyle(color: string | null): CSSProperties | undefined {
  if (!color) return undefined;
  return { color };
}

function InfoRow({
  label,
  value,
  valueStyle,
}: {
  label: string;
  value: string;
  valueStyle?: CSSProperties;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <dt className="text-sm text-zinc-500">{label}</dt>
      <dd
        className="text-right text-sm font-medium text-zinc-200"
        style={valueStyle}
        suppressHydrationWarning
      >
        {value}
      </dd>
    </div>
  );
}

export function ProfileSidebar({
  profile,
  canManageAccolades,
  grantorDiscordId,
  grantorRole,
  grantorIsWebmaster,
  completeness,
  canViewOnlineStatus,
}: ProfileSidebarProps) {
  const { badges, discordId, staffRank, leoRank, dojRank, electedOfficial } =
    profile;

  return (
    <div className="space-y-6">
      {completeness ? <ProfileCompleteness data={completeness} /> : null}

      <ContentCard className="p-5 sm:p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-violet-400">
          Details
        </h2>
        <dl className="mt-3 divide-y divide-white/[0.06]">
          {staffRank ? (
            <InfoRow
              label="Staff rank"
              value={staffRank.name}
              valueStyle={rankTextStyle(staffRank.color)}
            />
          ) : null}
          {leoRank ? (
            <InfoRow
              label="LEO rank"
              value={leoRank.name}
              valueStyle={rankTextStyle(leoRank.color)}
            />
          ) : null}
          {dojRank ? (
            <InfoRow
              label="DOJ rank"
              value={dojRank.name}
              valueStyle={rankTextStyle(dojRank.color)}
            />
          ) : null}
          {electedOfficial ? (
            <InfoRow
              label="Elected Official"
              value={electedOfficial.name}
              valueStyle={rankTextStyle(electedOfficial.color)}
            />
          ) : null}
          {!staffRank && !leoRank && !dojRank && !electedOfficial ? (
            <InfoRow label="Role" value="Member" />
          ) : null}
          <InfoRow label="Member since" value={formatDate(profile.memberSince)} />
          {profile.discord?.joinedAt ? (
            <InfoRow
              label="Discord join"
              value={formatDate(profile.discord.joinedAt)}
            />
          ) : null}
          <InfoRow
            label="Last active"
            value={canViewOnlineStatus ? profile.online.label : "Hidden"}
          />
        </dl>
      </ContentCard>

      <ProfileAccoladesSection
        discordId={discordId}
        badges={badges}
        canManage={canManageAccolades}
        grantorDiscordId={grantorDiscordId}
        grantorRole={grantorRole}
        grantorIsWebmaster={grantorIsWebmaster}
      />
    </div>
  );
}
