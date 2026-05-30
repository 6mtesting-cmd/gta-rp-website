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
    <section className="border-t border-white/10 bg-white/[0.02]">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div>
          <p className="text-sm font-medium uppercase tracking-wider text-violet-400">
            Team
          </p>
          <h2 className="mt-2 text-3xl font-bold text-white">Leadership</h2>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">
            The founders behind {siteConfig.name}.
          </p>
        </div>

        {loadError ? (
          <p className="mt-8 text-sm text-zinc-500">
            Leadership list is temporarily unavailable.
          </p>
        ) : founders.length === 0 ? (
          <p className="mt-8 text-sm text-zinc-500">
            No founders found on Discord yet.
          </p>
        ) : (
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {founders.map((member) => (
              <StaffMemberCard key={member.id} member={member} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
