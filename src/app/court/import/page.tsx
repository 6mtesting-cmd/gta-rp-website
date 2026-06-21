import { ContentCard } from "@/components/layout/ContentCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { CourtCaseImportForm } from "@/components/court/CourtCaseImportForm";
import { assertCourtDevPage } from "@/lib/court-dev-guard";
import { getViewerContextFromCookies } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function CourtImportPage() {
  assertCourtDevPage();
  const ctx = await getViewerContextFromCookies();

  if (!ctx) {
    return (
      <>
        <PageHeader
          eyebrow="Court"
          title="Import record"
          description="Sign in to manually import arrest records for local testing."
        />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <a
              href="/api/auth/discord?returnTo=/court/import"
              className="flex w-full items-center justify-center rounded-xl bg-[#5865F2] px-5 py-3 font-medium text-white transition hover:bg-[#4752C4]"
            >
              Sign in with Discord
            </a>
          </ContentCard>
        </div>
      </>
    );
  }

  if (!ctx.scopes.includes("court.manage")) {
    return (
      <>
        <PageHeader eyebrow="Court" title="Import record" />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-300">
              You do not have permission to import court records.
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
        title="Import record"
        description="Manually create arrest records for local testing before CAD/MDT integration."
      />
      <CourtCaseImportForm />
    </>
  );
}
