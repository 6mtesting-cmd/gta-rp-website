import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageContainer } from "@/components/layout/PageContainer";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { ProfileSidebar } from "@/components/profile/ProfileSidebar";
import { ProfileTabs } from "@/components/profile/ProfileTabs";
import { loadProfilePageData } from "@/lib/profile-page-data";
import { siteConfig } from "@/lib/site-config";

type ProfilePageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: ProfilePageProps): Promise<Metadata> {
  const { id } = await params;
  const data = await loadProfilePageData(id);
  if (!data) {
    return { title: `Profile | ${siteConfig.name}` };
  }
  return {
    title: `${data.profile.displayName} | ${siteConfig.name}`,
    description:
      data.profile.bio?.slice(0, 160) ??
      `View ${data.profile.displayName}'s profile on ${siteConfig.name}.`,
  };
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { id } = await params;
  const data = await loadProfilePageData(id);
  if (!data) notFound();

  return (
    <PageContainer>
      <ProfileHeader data={data} />

      <div className="mt-8 grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <ProfileSidebar
          profile={data.profile}
          canManageAccolades={data.viewer.canManageAccolades}
          grantorDiscordId={data.viewer.grantorDiscordId}
          grantorRole={data.viewer.grantorRole}
          grantorIsWebmaster={data.viewer.grantorIsWebmaster}
          completeness={data.completeness}
          canViewOnlineStatus={
            data.viewer.isSelf || data.viewer.canViewOnlineStatus
          }
        />
        <ProfileTabs data={data} />
      </div>
    </PageContainer>
  );
}
