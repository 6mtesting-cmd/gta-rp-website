import Link from "next/link";

import { ContentCard } from "@/components/layout/ContentCard";
import { formatDate } from "@/components/profile/format-date";
import type { ProfileData } from "@/lib/profile-types";

type ProfileShowcaseProps = {
  profile: ProfileData;
};

function ShowcaseStat({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-3">
      <p className="text-lg font-semibold text-white">{value}</p>
      <p className="mt-0.5 text-xs text-zinc-500">{label}</p>
    </div>
  );
}

export function ProfileShowcase({ profile }: ProfileShowcaseProps) {
  const { showcase, stats, memberSince, discord } = profile;

  return (
    <ContentCard className="p-5 sm:p-6">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-fuchsia-300">
        Showcase
      </h2>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <ShowcaseStat label="Followers" value={stats.followers} />
        <ShowcaseStat label="Following" value={stats.following} />
        <ShowcaseStat label="Accolades" value={showcase.accoladeCount} />
        {showcase.applicationCount !== null ? (
          <ShowcaseStat
            label="Applications"
            value={showcase.applicationCount}
          />
        ) : (
          <ShowcaseStat
            label="Member since"
            value={memberSince ? formatDate(memberSince) : "—"}
          />
        )}
      </div>

      {showcase.highlightAccolades.length > 0 ? (
        <div className="mt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Highlights
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {showcase.highlightAccolades.map((label) => (
              <span
                key={label}
                className="inline-flex rounded-full border border-violet-500/25 bg-violet-500/10 px-2.5 py-0.5 text-xs font-medium text-violet-200"
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {showcase.rosters.length > 0 ? (
        <div className="mt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Rosters
          </p>
          <ul className="mt-2 space-y-2">
            {showcase.rosters.map((roster) => (
              <li key={roster.slug}>
                <Link
                  href={`/roster/${roster.slug}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2 transition hover:bg-white/[0.06]"
                >
                  <span className="text-sm font-medium text-white">
                    {roster.name}
                  </span>
                  <span className="truncate text-xs text-zinc-500">
                    {roster.rank ?? "Member"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {discord?.joinedAt ? (
        <p className="mt-5 text-xs text-zinc-500">
          In Discord since {formatDate(discord.joinedAt)}
        </p>
      ) : null}

      {showcase.showCourtLink ? (
        <div className="mt-4">
          <Link
            href="/court/my-records"
            className="inline-flex text-sm font-medium text-violet-300 transition hover:text-violet-200"
          >
            View my court records →
          </Link>
        </div>
      ) : null}
    </ContentCard>
  );
}
