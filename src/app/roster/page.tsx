import Link from "next/link";

import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { listRosterSummaries } from "@/lib/roster-page-data";

// DB-backed, so render per-request (no build-time prerender / Supabase at build).
export const dynamic = "force-dynamic";

export default async function RosterPage() {
  const rosters = await listRosterSummaries();

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Community"
        title="Rosters"
        description="Browse our community rosters."
      />

      {rosters.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
          No rosters have been created yet. Check back soon.
        </p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rosters.map((roster) => (
            <Link
              key={roster.id}
              href={`/roster/${roster.slug}`}
              className="group flex flex-col rounded-2xl border border-border bg-surface p-5 transition hover:border-white/25"
            >
              <h2 className="text-lg font-semibold text-white group-hover:text-violet-200">
                {roster.name}
              </h2>
              {roster.description ? (
                <p className="mt-2 line-clamp-3 text-sm text-zinc-400">
                  {roster.description}
                </p>
              ) : null}
              <p className="mt-4 text-xs font-medium uppercase tracking-wider text-zinc-500">
                {roster.memberCount}{" "}
                {roster.memberCount === 1 ? "member" : "members"}
              </p>
            </Link>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
