import { ContentCard } from "@/components/layout/ContentCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { CourtMyRecords } from "@/components/court/CourtMyRecords";
import { assertCourtDevPage } from "@/lib/court-dev-guard";
import { getViewerContextFromCookies } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function CourtMyRecordsPage() {
  assertCourtDevPage();
  const ctx = await getViewerContextFromCookies();

  if (!ctx) {
    return (
      <>
        <PageHeader
          eyebrow="Court"
          title="My records"
          description="Sign in with Discord to view your arrest records and file appeals."
        />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-400">
              You need to sign in to see records linked to your Discord account.
            </p>
            <a
              href="/api/auth/discord?returnTo=/court/my-records"
              className="mt-5 flex w-full items-center justify-center gap-3 rounded-xl bg-[#5865F2] px-5 py-3 font-medium text-white transition hover:bg-[#4752C4]"
            >
              Sign in with Discord
            </a>
          </ContentCard>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Court"
        title="My records"
        description="View your arrest records and file appeals after 30 days."
      />
      <CourtMyRecords />
    </>
  );
}
