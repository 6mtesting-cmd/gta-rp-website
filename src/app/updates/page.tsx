import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { UpdateCard } from "@/components/updates/UpdateCard";
import {
  formatUpdateDate,
  listAllSiteUpdates,
} from "@/lib/site-updates-merged";

export const metadata = {
  title: "Updates",
  description:
    "News and milestones from Leonida State as we build toward launch.",
};

export const dynamic = "force-dynamic";

export default async function UpdatesPage() {
  const updates = await listAllSiteUpdates();

  return (
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="News"
        title="Community updates"
        description="News and milestones as we build toward launch — not technical release notes."
      />

      <div className="mt-10 grid gap-6">
        {updates.map((update) => (
          <UpdateCard
            key={`${update.source ?? "seed"}-${update.slug}`}
            update={update}
            formattedDate={formatUpdateDate(update.date)}
          />
        ))}
      </div>
    </PageContainer>
  );
}
