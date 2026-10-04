import Link from "next/link";

import { ListingsManager } from "@/components/admin/ListingsManager";
import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { getViewerContextFromCookies } from "@/lib/permissions";

export default async function AdminListingsPage() {
  const ctx = await getViewerContextFromCookies();

  if (!ctx) {
    return (
      <PageContainer>
        <PageHeader
          eyebrow="Admin"
          title="Listings"
          description="Sign in with Discord to manage real estate and businesses."
        />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-400">
              You need to sign in with an admin Discord account to manage
              listings.
            </p>
            <a
              href="/api/auth/discord?returnTo=/admin/listings"
              className="mt-5 flex w-full items-center justify-center gap-3 rounded-xl bg-[#5865F2] px-5 py-3 font-medium text-white transition hover:bg-[#4752C4]"
            >
              Sign in with Discord
            </a>
          </ContentCard>
        </div>
      </PageContainer>
    );
  }

  if (!ctx.scopes.includes("settings.manage")) {
    return (
      <PageContainer>
        <PageHeader eyebrow="Admin" title="Listings" />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-300">
              You don&apos;t have permission to manage listings.
            </p>
            <Link
              href="/admin"
              className="mt-5 inline-block text-sm text-violet-300 hover:text-violet-200"
            >
              Back to admin
            </Link>
          </ContentCard>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="Admin"
        title="Listings"
        description="Add properties and businesses, then mark them available or unavailable."
      />
      <ListingsManager />
    </PageContainer>
  );
}
