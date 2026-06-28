import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { siteConfig } from "@/lib/site-config";
import { listStoredSiteUpdates } from "@/lib/site-updates-store";
import { SITE_UPDATES } from "@/lib/site-updates";

export const metadata = {
  title: "Updates",
  description:
    "News and milestones from our GTA 6 roleplay community as we build toward launch.",
};

export const dynamic = "force-dynamic";

function formatUpdateDate(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export default async function UpdatesPage() {
  const storedUpdates = await listStoredSiteUpdates();
  const seedUpdates = SITE_UPDATES.map((update) => ({
    ...update,
    source: "seed" as const,
  }));

  const updates = [...storedUpdates, ...seedUpdates].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  return (
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="News"
        title="Community updates"
        description="Milestones, announcements, and progress as we build toward launch. Recent site improvements are posted automatically after each release."
      />

      <div className="mt-10 grid gap-6">
        {updates.map((update) => (
          <ContentCard key={update.slug}>
            <div className="flex flex-wrap items-center gap-2">
              <time
                dateTime={update.date}
                className="text-xs font-medium uppercase tracking-wider text-violet-400"
              >
                {formatUpdateDate(update.date)}
              </time>
              {update.source === "deploy" ? (
                <span className="rounded-full border border-zinc-700 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                  Release
                </span>
              ) : null}
            </div>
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
