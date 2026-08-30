import { MembersDirectory } from "@/components/members/MembersDirectory";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  enrichMembersWithRoleColors,
  fetchStaffRoleColorMap,
} from "@/lib/discord-role-colors";
import { enrichMembersWithClassifiedStatus } from "@/lib/classified-members";
import { attachPublicAccoladeLabels } from "@/lib/accolades-store";
import { getGuildDirectory } from "@/lib/guild-directory";
import { maybeSyncMembersFromDiscord } from "@/lib/members-sync";
import { listMembers } from "@/lib/staff-users";

export const dynamic = "force-dynamic";

export default async function MembersPage() {
  await maybeSyncMembersFromDiscord();

  const [members, roleColorMap, guildDirectory] = await Promise.all([
    listMembers(),
    fetchStaffRoleColorMap(),
    getGuildDirectory(),
  ]);
  const initialMembers = await attachPublicAccoladeLabels(
    enrichMembersWithClassifiedStatus(
      enrichMembersWithRoleColors(members, roleColorMap),
      guildDirectory,
    ),
  );

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Community"
        title="Citizens"
        description="Browse the community. Citizens sync from Discord automatically."
      />
      <MembersDirectory
        initialMembers={initialMembers}
        roleColorMap={roleColorMap}
      />
    </PageContainer>
  );
}
