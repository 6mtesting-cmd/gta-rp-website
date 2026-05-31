import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { RosterView } from "@/components/roster/RosterView";
import { loadRoster } from "@/lib/roster-page-data";
import { siteConfig } from "@/lib/site-config";

type RosterDetailPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: RosterDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadRoster(slug);
  return {
    title: `${data?.roster.name ?? "Roster"} | ${siteConfig.name}`,
  };
}

export default async function RosterDetailPage({
  params,
}: RosterDetailPageProps) {
  const { slug } = await params;
  const data = await loadRoster(slug);
  if (!data) notFound();

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Roster"
        title={data.roster.name}
        description={data.roster.description ?? undefined}
      />

      <RosterView data={data} />
    </PageContainer>
  );
}
