import { ContentCard } from "@/components/layout/ContentCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { CourtAppealQueue } from "@/components/court/CourtAppealQueue";
import { assertCourtDevPage } from "@/lib/court-dev-guard";
import { getViewerContextFromCookies } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function CourtReviewPage() {
  assertCourtDevPage();
  const ctx = await getViewerContextFromCookies();

  if (!ctx) {
    return (
      <>
        <PageHeader
          eyebrow="Court"
          title="Review appeals"
          description="Sign in with Discord to review court appeals."
        />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <a
              href="/api/auth/discord?returnTo=/court/review"
              className="flex w-full items-center justify-center rounded-xl bg-[#5865F2] px-5 py-3 font-medium text-white transition hover:bg-[#4752C4]"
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
        <PageHeader eyebrow="Court" title="Review appeals" />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-300">
              You do not have permission to review court appeals.
            </p>
          </ContentCard>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Court"
        title="Review appeals"
        description="Pending appeals waiting for court staff review."
      />
      <CourtAppealQueue />
    </>
  );
}
