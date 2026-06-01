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
      <ApplicationsList />
    </PageContainer>
  );
}
