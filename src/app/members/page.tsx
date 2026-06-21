import { MembersDirectory } from "@/components/members/MembersDirectory";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  enrichMembersWithRoleColors,
  fetchStaffRoleColorMap,
} from "@/lib/discord-role-colors";
import { listMembers } from "@/lib/staff-users";

export const dynamic = "force-dynamic";

export default async function MembersPage() {
  const [members, roleColorMap] = await Promise.all([
    listMembers(),
    fetchStaffRoleColorMap(),
  ]);
  const initialMembers = enrichMembersWithRoleColors(members, roleColorMap);

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Community"
        title="Members"
        description="Browse the community. Search by name or Discord handle, and see who's online."
      />
      <MembersDirectory
        initialMembers={initialMembers}
        roleColorMap={roleColorMap}
      />
    </PageContainer>
  );
}
