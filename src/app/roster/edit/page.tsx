import Link from "next/link";

import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { RosterView } from "@/components/roster/RosterView";
import { cn } from "@/lib/cn";
import { getViewerContextFromCookies } from "@/lib/permissions";
import { listRosterSummaries, loadRoster } from "@/lib/roster-page-data";

// Staff-gated editing surface. Always per-request (auth + DB).
export const dynamic = "force-dynamic";

type RosterEditPageProps = {
  searchParams: Promise<{ tab?: string }>;
};

export default async function RosterEditPage({
  searchParams,
}: RosterEditPageProps) {
  const { tab } = await searchParams;
  const ctx = await getViewerContextFromCookies();

  // Not signed in.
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
              You need to sign in with a staff Discord account to edit rosters.
            </p>
            <a
              href="/api/auth/discord?returnTo=/roster/edit"
              className="mt-5 flex w-full items-center justify-center gap-3 rounded-xl bg-[#5865F2] px-5 py-3 font-medium text-white transition hover:bg-[#4752C4]"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-5 w-5 fill-current"
              >
                <path d="M20.317 4.369A19.791 19.791 0 0 0 16.885 3.2a13.237 13.237 0 0 0-.635 1.315 18.027 18.027 0 0 0-5.487 0 12.64 12.64 0 0 0-.635-1.315A19.736 19.736 0 0 0 3.677 4.37C1.453 7.885.863 11.337 1.088 14.731c2.063 1.524 4.062 2.451 6.013 3.061a14.978 14.978 0 0 0 1.285-2.081 12.878 12.878 0 0 1-2.032-.974c.172-.125.34-.256.502-.392 3.907 1.823 8.135 1.823 11.998 0 .163.136.33.267.502.392a12.877 12.877 0 0 1-2.031.974 14.978 14.978 0 0 0 1.285 2.081c1.951-.61 3.95-1.537 6.013-3.061.276-3.912-.474-7.327-2.223-10.362ZM8.02 13.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.419 0 1.334-.956 2.419-2.157 2.419Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.419 0 1.334-.946 2.419-2.157 2.419Z" />
              </svg>
              Sign in with Discord
            </a>
          </ContentCard>
        </div>
      </PageContainer>
    );
  }

  // Signed in without roster-management permission.
  if (!ctx.scopes.includes("rosters.manage")) {
    return (
      <PageContainer>
        <PageHeader eyebrow="Staff" title="Edit rosters" />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-300">
              You don&apos;t have permission to edit rosters.
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              If you believe this is a mistake, ask an admin to review your
              Discord roles.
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

  const rosters = await listRosterSummaries();

  if (rosters.length === 0) {
    return (
      <PageContainer>
        <PageHeader
          eyebrow="Staff"
          title="Edit rosters"
          description="There are no rosters yet."
        />
        <p className="mt-10 max-w-md rounded-2xl border border-border bg-surface px-4 py-8 text-sm text-zinc-400">
          An admin needs to create a roster first.{" "}
          {ctx.isAdmin ? (
            <Link href="/admin" className="text-violet-300 hover:text-violet-200">
              Create one in the admin panel.
            </Link>
          ) : null}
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
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          eyebrow="Staff"
          title="Edit rosters"
          description="Add members by Discord ID and manage their details."
        />

        <Link
          href={`/roster?tab=${activeSlug}`}
          className="mt-1 inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-white/[0.04] px-3.5 py-2 text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
        >
          View public roster
        </Link>
      </div>

      <div className="mt-8 flex w-fit flex-wrap gap-1 rounded-xl border border-border bg-surface p-1">
        {rosters.map((roster) => {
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

      {data ? (
        <RosterView key={data.roster.id} data={data} editing />
      ) : (
        <p className="mt-10 text-sm text-zinc-500">Roster unavailable.</p>
      )}
    </PageContainer>
  );
}
