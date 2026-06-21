import { Suspense } from "react";

import { CourtSidebar } from "@/components/court/CourtSidebar";
import { assertCourtDevPage } from "@/lib/court-dev-guard";
import { getViewerContextFromCookies } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function CourtLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  assertCourtDevPage();

  const ctx = await getViewerContextFromCookies();
  const canReview = Boolean(ctx?.scopes.includes("court.review"));
  const canManage = Boolean(ctx?.scopes.includes("court.manage"));

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:gap-8">
      <Suspense fallback={<aside className="md:w-60 md:shrink-0" />}>
        <CourtSidebar canReview={canReview} canManage={canManage} />
      </Suspense>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
