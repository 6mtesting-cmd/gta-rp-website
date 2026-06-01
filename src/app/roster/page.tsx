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

function PencilIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden className="h-4 w-4">
      <path d="M13.586 3.586a2 2 0 1 1 2.828 2.828l-.793.793-2.828-2.828.793-.793ZM11.379 5.793 3 14.172V17h2.828l8.38-8.379-2.83-2.828Z" />
    </svg>
  );
}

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
  const canEdit = Boolean(data?.permissions.isStaff);

  return (
    <PageContainer>
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          eyebrow="Community"
          title="Rosters"
          description="Browse our community rosters, synced from Discord."
        />

        {canEdit ? (
          <Link
            href={`/roster/edit?tab=${activeSlug}`}
            className="mt-1 inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-white/[0.04] px-3.5 py-2 text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
          >
            <PencilIcon />
            Edit
          </Link>
        ) : null}
      </div>

      <div className="mt-8 flex w-fit flex-wrap gap-1 rounded-xl border border-border bg-surface p-1">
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
        <RosterView key={data.roster.id} data={data} editing={false} />
      ) : (
        <p className="mt-10 text-sm text-zinc-500">Roster unavailable.</p>
      )}
    </PageContainer>
  );
}
