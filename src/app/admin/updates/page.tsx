import Link from "next/link";

import { AdminUpdatesManager } from "@/components/admin/AdminUpdatesManager";
import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { getViewerContextFromCookies } from "@/lib/permissions";

export default async function AdminUpdatesPage() {
  const ctx = await getViewerContextFromCookies();

  if (!ctx) {
    return (
      <PageContainer>
        <PageHeader
          eyebrow="Admin"
          title="Community updates"
          description="Sign in with Discord to publish community news."
        />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-400">
              You need to sign in with an admin Discord account to publish updates.
            </p>
            <a
              href="/api/auth/discord?returnTo=/admin/updates"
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
        <PageHeader eyebrow="Admin" title="Community updates" />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-300">
              You don&apos;t have permission to publish updates.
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
        title="Community updates"
        description="Publish manual news posts without deploying code."
      />
      <AdminUpdatesManager />
    </PageContainer>
  );
}
