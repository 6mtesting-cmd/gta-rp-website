import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { siteConfig } from "@/lib/site-config";
import { SITE_UPDATES } from "@/lib/site-updates";

export const metadata = {
  title: "Updates",
  description:
    "News and milestones from our GTA 6 roleplay community as we build toward launch.",
};

function formatUpdateDate(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export default function UpdatesPage() {
  const updates = [...SITE_UPDATES].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  return (
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="News"
        title="Community updates"
        description="Milestones, announcements, and progress as we build toward launch. Check back for new posts."
      />

      <div className="mt-10 grid gap-6">
        {updates.map((update) => (
          <ContentCard key={update.slug}>
            <time
              dateTime={update.date}
              className="text-xs font-medium uppercase tracking-wider text-violet-400"
            >
              {formatUpdateDate(update.date)}
            </time>
            <h2 className="mt-2 text-xl font-semibold text-white">{update.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              {update.summary}
            </p>
            <div className="mt-4 space-y-3">
              {update.body.map((paragraph) => (
                <p key={paragraph} className="text-sm leading-relaxed text-zinc-300">
                  {paragraph}
                </p>
              ))}
            </div>
          </ContentCard>
        ))}
      </div>

      <p className="mt-8 text-center text-sm text-zinc-500">
        Want the latest in real time?{" "}
        <a
          href={siteConfig.discordInvite}
          target="_blank"
          rel="noopener noreferrer"
          className="text-violet-300 transition hover:text-violet-200"
        >
          Join our Discord
        </a>
        .
      </p>
    </PageContainer>
  );
}
