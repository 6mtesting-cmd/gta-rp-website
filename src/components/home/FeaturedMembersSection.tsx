import Image from "next/image";
import Link from "next/link";

import { ContentCard } from "@/components/layout/ContentCard";
import type { FeaturedMember } from "@/lib/featured-members";

type FeaturedMembersSectionProps = {
  members: FeaturedMember[];
};

function FeaturedMemberCard({ member }: { member: FeaturedMember }) {
  return (
    <ContentCard
      className={`h-full transition ${
        member.profileHref ? "group-hover:border-white/25" : ""
      }`}
    >
      <div className="flex items-start gap-4">
        <Image
          src={member.avatarUrl}
          alt={member.name}
          width={56}
          height={56}
          className="h-14 w-14 rounded-full border border-white/10 object-cover"
        />
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-white group-hover:text-violet-200">
            {member.name}
          </h3>
          {member.role ? (
            <p className="mt-1 text-xs font-medium uppercase tracking-wide text-violet-300">
              {member.role}
            </p>
          ) : null}
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-zinc-400">
            {member.bio?.trim() || "Community member on Leonida State."}
          </p>
        </div>
      </div>
    </ContentCard>
  );
}

export function FeaturedMembersSection({ members }: FeaturedMembersSectionProps) {
  if (members.length === 0) return null;

  return (
    <section>
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-white">Member spotlights</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Early community members helping shape Leonida State.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((member) => (
          member.profileHref ? (
            <Link
              key={member.discordId}
              href={member.profileHref}
              className="group block"
            >
              <FeaturedMemberCard member={member} />
            </Link>
          ) : (
            <div key={member.discordId}>
              <FeaturedMemberCard member={member} />
            </div>
          )
        ))}
      </div>
    </section>
  );
}
