import { Suspense } from "react";

import { ReviewSidebar } from "@/components/applications/ReviewSidebar";
import { listAllTypes } from "@/lib/application-store";
import { getViewerContextFromCookies } from "@/lib/permissions";

// App Panel shell. The sidebar (and the whole panel chrome) only renders for
// viewers who can review applications; everyone else falls through to the
// page's own sign-in / no-access card.
export default async function ReviewboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getViewerContextFromCookies();
  const canReview = Boolean(ctx?.scopes.includes("applications.review"));
  const canManage = Boolean(ctx?.scopes.includes("applications.manage"));

  if (!canReview && !canManage) {
    return <>{children}</>;
  }

  const types = await listAllTypes();
  const typeLinks = types.map((type) => ({ slug: type.slug, name: type.name }));

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:gap-8">
      <Suspense fallback={<aside className="md:w-60 md:shrink-0" />}>
        <ReviewSidebar types={typeLinks} canManage={canManage} />
      </Suspense>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
