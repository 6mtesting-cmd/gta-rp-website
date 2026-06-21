import Link from "next/link";
import { notFound } from "next/navigation";

import { ContentCard } from "@/components/layout/ContentCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { CourtAppealDetail } from "@/components/court/CourtAppealDetail";
import { assertCourtDevPage } from "@/lib/court-dev-guard";
import { getAppealById } from "@/lib/court-store";
import { getViewerContextFromCookies } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function CourtReviewDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  assertCourtDevPage();
  const ctx = await getViewerContextFromCookies();

  if (!ctx) {
    return (
      <>
        <PageHeader eyebrow="Court" title="Appeal detail" />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <a
              href="/api/auth/discord?returnTo=/court/review"
              className="flex w-full items-center justify-center rounded-xl bg-[#5865F2] px-5 py-3 font-medium text-white"
            >
              Sign in with Discord
            </a>
          </ContentCard>
        </div>
      </>
    );
  }

  if (!ctx.scopes.includes("court.review")) {
    return (
      <>
        <PageHeader eyebrow="Court" title="Appeal detail" />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-300">Access denied.</p>
          </ContentCard>
        </div>
      </>
    );
  }

  const appealId = Number((await params).id);
  if (!Number.isInteger(appealId) || appealId <= 0) notFound();

  const appeal = await getAppealById(appealId);
  if (!appeal) notFound();

  return (
    <>
      <Link
        href="/court/review"
        className="text-sm text-violet-300 hover:text-violet-200"
      >
        ← Back to appeal queue
      </Link>
      <PageHeader eyebrow="Court" title="Appeal detail" />
      <CourtAppealDetail appeal={appeal} />
    </>
  );
}
