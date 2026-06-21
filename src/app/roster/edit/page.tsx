import Link from "next/link";

import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { RosterView } from "@/components/roster/RosterView";
import { cn } from "@/lib/cn";
import { getViewerContextFromCookies } from "@/lib/permissions";
import {
  listEditableRosterSummaries,
  loadRoster,
} from "@/lib/roster-page-data";

export const dynamic = "force-dynamic";

type RosterEditPageProps = {
  searchParams: Promise<{ tab?: string }>;
};

export default async function RosterEditPage({
  searchParams,
}: RosterEditPageProps) {
  const { tab } = await searchParams;
  const ctx = await getViewerContextFromCookies();

  if (!ctx) {
    return (
      <PageContainer>
        <PageHeader
          eyebrow="Staff"
          title="Edit rosters"
          description="Sign in with Discord to manage roster members."
        />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-400">
              You need to sign in with Discord to edit rosters.
            </p>
            <a
              href="/api/auth/discord?returnTo=/roster/edit"
              className="mt-5 flex w-full items-center justify-center gap-3 rounded-xl bg-[#5865F2] px-5 py-3 font-medium text-white transition hover:bg-[#4752C4]"
            >
              Sign in with Discord
            </a>
          </ContentCard>
        </div>
      </PageContainer>
    );
  }

  const editableRosters = await listEditableRosterSummaries();

  if (editableRosters.length === 0) {
    return (
      <PageContainer>
        <PageHeader eyebrow="Staff" title="Edit rosters" />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-300">
              You don&apos;t have permission to edit any roster.
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              Staff roster editing requires Community Director or higher.
              Police roster editing requires Assistant Chief of Police or
              higher.
            </p>
            <Link
              href="/roster"
              className="mt-5 inline-block text-sm text-violet-300 hover:text-violet-200"
            >
              Back to rosters
            </Link>
          </ContentCard>
        </div>
      </PageContainer>
    );
  }

  const activeSlug =
    tab && editableRosters.some((roster) => roster.slug === tab)
      ? tab
      : editableRosters[0].slug;

  const data = await loadRoster(activeSlug);

  return (
    <PageContainer>
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          eyebrow="Staff"
          title="Edit rosters"
          description="Staff and police rosters sync from Discord automatically. Update callsigns, badges, and other details below."
        />

        <Link
          href={`/roster?tab=${activeSlug}`}
          className="mt-1 inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-white/[0.04] px-3.5 py-2 text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
        >
          View public roster
        </Link>
      </div>

      {editableRosters.length > 1 ? (
        <div className="mt-8 flex w-fit flex-wrap gap-1 rounded-xl border border-border bg-surface p-1">
          {editableRosters.map((roster) => {
            const isActive = roster.slug === activeSlug;
            return (
              <Link
                key={roster.id}
                href={`/roster/edit?tab=${roster.slug}`}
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
      ) : null}

      {data ? (
        <RosterView key={data.roster.id} data={data} editing />
      ) : (
        <p className="mt-10 text-sm text-zinc-500">Roster unavailable.</p>
      )}
    </PageContainer>
  );
}
