import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageSection } from "@/components/layout/PageSection";
import { StaffMemberCard } from "@/components/StaffMemberCard";
import { getGroupedDiscordStaffMembers } from "@/lib/discord-staff-cache";
import { siteConfig } from "@/lib/site-config";

export async function StaffPreview() {
  let founders: Awaited<
    ReturnType<typeof getGroupedDiscordStaffMembers>
  >["leadership"] = [];
  let loadError = false;

  try {
    const grouped = await getGroupedDiscordStaffMembers();
    founders = grouped.leadership;
  } catch (error) {
    console.error("Failed to load leadership preview:", error);
    loadError = true;
  }

  return (
    <PageSection>
      <PageContainer>
        <PageHeader
          eyebrow="Team"
          title="Leadership"
          description={`The founders behind ${siteConfig.name}.`}
        />

        {loadError ? (
          <p className="mt-10 text-sm text-zinc-500">
            Leadership list is temporarily unavailable.
          </p>
        ) : founders.length === 0 ? (
          <p className="mt-10 text-sm text-zinc-500">
            No founders found on Discord yet.
          </p>
        ) : (
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {founders.map((member) => (
              <StaffMemberCard key={member.id} member={member} />
            ))}
          </div>
        )}
      </PageContainer>
    </PageSection>
  );
}
