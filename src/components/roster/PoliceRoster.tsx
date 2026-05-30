import { PageHeader } from "@/components/layout/PageHeader";
import { RosterGrid } from "@/components/RosterGrid";
import {
  fetchGroupedDiscordPoliceMembers,
  POLICE_CATEGORY_LABELS,
  POLICE_CATEGORY_ORDER,
  type GroupedPoliceMembers,
} from "@/lib/discord-police";

export async function PoliceRoster() {
  let grouped: GroupedPoliceMembers = {
    chief: [],
    assistantChief: [],
    command: [],
    supervision: [],
    officers: [],
  };
  let loadError = false;

  try {
    grouped = await fetchGroupedDiscordPoliceMembers();
  } catch (error) {
    console.error("Failed to load Discord police members:", error);
    loadError = true;
  }

  const totalCount = POLICE_CATEGORY_ORDER.reduce(
    (count, category) => count + grouped[category].length,
    0,
  );

  return (
    <div className="mt-10">
      <PageHeader
        eyebrow="Department"
        title="Police roster"
        description="Active department members, live synced from Discord whenever you view this page."
      />

      {loadError ? (
        <p className="mt-8 text-sm text-zinc-500">
          Police roster is temporarily unavailable.
        </p>
      ) : totalCount === 0 ? (
        <p className="mt-8 text-sm text-zinc-500">
          No police members found on Discord yet.
        </p>
      ) : (
        <div className="mt-10">
          <RosterGrid
            sections={POLICE_CATEGORY_ORDER.map((category) => ({
              title: POLICE_CATEGORY_LABELS[category],
              members: grouped[category],
            }))}
          />
        </div>
      )}
    </div>
  );
}
