import { Suspense } from "react";

import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { PoliceRoster } from "@/components/roster/PoliceRoster";
import { RosterTabs } from "@/components/roster/RosterTabs";
import { StaffRoster } from "@/components/roster/StaffRoster";

export const revalidate = 300;

type RosterPageProps = {
  searchParams: Promise<{ tab?: string }>;
};

function RosterLoading() {
  return <p className="mt-10 text-sm text-zinc-500">Loading roster...</p>;
}

export default async function RosterPage({ searchParams }: RosterPageProps) {
  const params = await searchParams;
  const activeTab = params.tab === "police" ? "police" : "staff";

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Community"
        title="Rosters"
        description="View our staff team and police department, synced from Discord."
      />

      <div className="mt-8">
        <Suspense fallback={<div className="h-11" />}>
          <RosterTabs activeTab={activeTab} />
        </Suspense>
      </div>

      <Suspense fallback={<RosterLoading />}>
        {activeTab === "police" ? <PoliceRoster /> : <StaffRoster />}
      </Suspense>
    </PageContainer>
  );
}
