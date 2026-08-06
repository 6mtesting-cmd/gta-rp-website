import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageSection } from "@/components/layout/PageSection";
import { StaffMemberCard } from "@/components/StaffMemberCard";
import { resolveDisplayName } from "@/lib/classified-display";
import { getGroupedDiscordStaffMembers } from "@/lib/discord-staff-cache";
import { getSiteSettings } from "@/lib/settings-store";

export async function StaffPreview() {
  const settings = await getSiteSettings();
  let founders: Awaited<
    ReturnType<typeof getGroupedDiscordStaffMembers>
  >["leadership"] = [];
  let loadError = false;

  try {
    const grouped = await getGroupedDiscordStaffMembers();
    founders = grouped.leadership.map((member) => {
      const isClassified = Boolean(member.isClassified);
      if (!isClassified) return { ...member, isClassified: false };

      return {
        ...member,
        name: resolveDisplayName(member.name, true, member.id, null),
        avatarUrl: "",
        discordUsername: "",
        isClassified: true,
      };
    });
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
          description={`The founders behind ${settings.siteName}.`}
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
