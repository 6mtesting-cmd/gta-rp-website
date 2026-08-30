import Link from "next/link";

import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { ApplicationsList } from "@/components/applications/ApplicationsList";

// Backed by the applications store + auth-aware API, so render per-request.
export const dynamic = "force-dynamic";

export default function ApplicationsPage() {
  return (
    <PageContainer>
      <PageHeader
        eyebrow="Community"
        title="Applications"
        description="Browse the applications that are currently open and apply."
      />
      <p className="mt-4 text-sm text-zinc-500">
        Already applied?{" "}
        <Link
          href="/applications/status"
          className="text-violet-300 hover:text-violet-200"
        >
          View my submissions
        </Link>
        .
      </p>
      <ApplicationsList />
    </PageContainer>
  );
}
