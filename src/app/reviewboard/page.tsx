import Link from "next/link";

import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { ReviewQueue } from "@/components/applications/ReviewQueue";
import { cn } from "@/lib/cn";
import { getSubmissionStats, getType } from "@/lib/application-store";
import { getViewerContextFromCookies } from "@/lib/permissions";

// Staff-gated review surface. Always per-request.
export const dynamic = "force-dynamic";

type ReviewBoardPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

function StatCard({
  label,
  value,
  sub,
  dot,
  valueClass,
}: {
  label: string;
  value: number;
  sub: string;
  dot: string;
  valueClass: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-zinc-300">{label}</p>
        <span className={cn("h-2 w-2 rounded-full", dot)} aria-hidden />
      </div>
      <p className={cn("mt-3 text-3xl font-bold", valueClass)}>{value}</p>
      <p className="mt-1 text-xs text-zinc-500">{sub}</p>
    </div>
  );
}

export default async function ReviewBoardPage({
  searchParams,
}: ReviewBoardPageProps) {
  const ctx = await getViewerContextFromCookies();

  if (!ctx) {
    return (
      <PageContainer>
        <PageHeader
          eyebrow="Review board"
          title="Application review"
          description="Sign in with Discord to review applications."
        />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-400">
              You need to sign in with a staff Discord account to review
              applications.
            </p>
            <a
              href="/api/auth/discord?returnTo=/reviewboard"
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

  if (!ctx.isStaff) {
    return (
      <PageContainer>
        <PageHeader eyebrow="Review board" title="Application review" />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-300">
              You don&apos;t have permission to review applications.
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              If you believe this is a mistake, ask an admin to review your
              Discord roles.
            </p>
            <Link
              href="/"
              className="mt-5 inline-block text-sm text-violet-300 hover:text-violet-200"
            >
              Back to home
            </Link>
          </ContentCard>
        </div>
      </PageContainer>
    );
  }

  const params = await searchParams;
  const typeSlug = typeof params.type === "string" ? params.type : null;

  // A specific application type selected in the sidebar -> its queue.
  if (typeSlug) {
    const type = await getType(typeSlug);
    return (
      <div>
        <PageHeader
          eyebrow="Review board"
          title={type?.name ?? typeSlug}
          description="Submissions for this application type."
        />
        <ReviewQueue type={typeSlug} />
      </div>
    );
  }

  // Dashboard -> aggregate stats.
  const stats = await getSubmissionStats();

  return (
    <div>
      <PageHeader
        eyebrow="Review board"
        title="App Dashboard"
        description="Review and manage applications."
      />

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Pending"
          value={stats.pending}
          sub="Awaiting review"
          dot="bg-amber-400"
          valueClass="text-amber-400"
        />
        <StatCard
          label="Accepted"
          value={stats.accepted}
          sub="Successfully accepted"
          dot="bg-emerald-400"
          valueClass="text-emerald-400"
        />
        <StatCard
          label="Denied"
          value={stats.denied}
          sub="Applications denied"
          dot="bg-red-400"
          valueClass="text-red-400"
        />
        <StatCard
          label="Total"
          value={stats.total}
          sub="All submissions"
          dot="bg-violet-400"
          valueClass="text-violet-300"
        />
      </div>
    </div>
  );
}
