import { MembersDirectory } from "@/components/members/MembersDirectory";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { listMembers } from "@/lib/staff-users";

export const dynamic = "force-dynamic";

export default async function MembersPage() {
  const initialMembers = await listMembers();

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Community"
        title="Members"
        description="Browse the community. Search by name or Discord handle, and see who's online."
      />
      <MembersDirectory initialMembers={initialMembers} />
    </PageContainer>
  );
}
