import { RosterGrid } from "@/components/RosterGrid";
import type { StaffCategory } from "@/lib/discord-staff";
import { getGroupedDiscordStaffMembers } from "@/lib/discord-staff-cache";

const CATEGORY_LABELS: Record<StaffCategory, string> = {
  leadership: "Leadership",
  management: "Management",
  developer: "Developer",
  staff: "Staff",
};

const CATEGORY_ORDER: StaffCategory[] = [
  "leadership",
  "developer",
  "management",
  "staff",
];

export async function StaffRoster() {
  let grouped: Awaited<ReturnType<typeof getGroupedDiscordStaffMembers>> = {
    leadership: [],
    management: [],
    developer: [],
    staff: [],
  };
  let loadError = false;

  try {
    grouped = await getGroupedDiscordStaffMembers();
  } catch (error) {
    console.error("Failed to load Discord staff members:", error);
    loadError = true;
  }

  const totalCount =
    grouped.leadership.length +
    grouped.management.length +
    grouped.developer.length +
    grouped.staff.length;

  return (
    <div>
      <div>
        <p className="text-sm font-medium uppercase tracking-wider text-violet-400">
          Team
        </p>
        <h2 className="mt-2 text-3xl font-bold text-white">Staff roster</h2>
        <p className="mt-2 max-w-2xl text-sm text-zinc-400">
          Our moderation and leadership team on Discord, synced live from the
          server.
        </p>
      </div>

      {loadError ? (
        <p className="mt-8 text-sm text-zinc-500">
          Staff roster is temporarily unavailable.
        </p>
      ) : totalCount === 0 ? (
        <p className="mt-8 text-sm text-zinc-500">
          No staff members found on Discord yet.
        </p>
      ) : (
        <div className="mt-10">
          <RosterGrid
            sections={CATEGORY_ORDER.map((category) => ({
              title: CATEGORY_LABELS[category],
              members: grouped[category],
            }))}
          />
        </div>
      )}
    </div>
  );
}
