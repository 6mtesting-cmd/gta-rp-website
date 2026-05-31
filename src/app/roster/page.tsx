import Link from "next/link";

import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { RosterView } from "@/components/roster/RosterView";
import { cn } from "@/lib/cn";
import { listRosterSummaries, loadRoster } from "@/lib/roster-page-data";

// DB-backed, so render per-request (no build-time prerender / Supabase at build).
export const dynamic = "force-dynamic";

type RosterPageProps = {
  searchParams: Promise<{ tab?: string }>;
};

export default async function RosterPage({ searchParams }: RosterPageProps) {
  const { tab } = await searchParams;
  const rosters = await listRosterSummaries();

  if (rosters.length === 0) {
    return (
      <PageContainer>
        <PageHeader
          eyebrow="Community"
          title="Rosters"
          description="Browse our community rosters."
        />
        <p className="mt-10 rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
          No rosters have been created yet. Check back soon.
        </p>
      </PageContainer>
    );
  }

  const activeSlug =
    tab && rosters.some((roster) => roster.slug === tab)
      ? tab
      : rosters[0].slug;

  const data = await loadRoster(activeSlug);

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Community"
        title="Rosters"
        description="Browse our community rosters, synced from Discord."
      />

      <div className="mt-8 flex flex-wrap gap-1 rounded-xl border border-border bg-surface p-1 w-fit">
        {rosters.map((roster) => {
          const isActive = roster.slug === activeSlug;
          return (
            <Link
              key={roster.id}
              href={`/roster?tab=${roster.slug}`}
              scroll={false}
              className={cn(
                "rounded-lg px-5 py-2.5 text-sm font-medium transition",
                isActive
                  ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-900/30"
                  : "text-zinc-400 hover:text-white",
              )}
            >
              {roster.name}
            </Link>
          );
        })}
      </div>

      {data?.roster.description ? (
        <p className="mt-4 max-w-2xl text-sm text-zinc-400">
          {data.roster.description}
        </p>
      ) : null}

      {data ? (
        <RosterView key={data.roster.id} data={data} />
      ) : (
        <p className="mt-10 text-sm text-zinc-500">Roster unavailable.</p>
      )}
    </PageContainer>
  );
}
