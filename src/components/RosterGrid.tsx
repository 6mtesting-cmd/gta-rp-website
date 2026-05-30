import { StaffMemberCard } from "@/components/StaffMemberCard";
import type { RosterMember } from "@/lib/discord-roster";

type RosterSection = {
  title: string;
  members: RosterMember[];
};

type RosterGridProps = {
  sections: RosterSection[];
};

function RosterCategorySection({ title, members }: RosterSection) {
  if (members.length === 0) return null;

  return (
    <div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {members.map((member) => (
          <StaffMemberCard key={member.id} member={member} />
        ))}
      </div>
    </div>
  );
}

export function RosterGrid({ sections }: RosterGridProps) {
  const visibleSections = sections.filter((section) => section.members.length > 0);

  if (visibleSections.length === 0) {
    return null;
  }

  return (
    <div className="space-y-10">
      {visibleSections.map((section) => (
        <RosterCategorySection
          key={section.title}
          title={section.title}
          members={section.members}
        />
      ))}
    </div>
  );
}
