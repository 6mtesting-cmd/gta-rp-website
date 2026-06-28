import { ContentCard } from "@/components/layout/ContentCard";
import { DeployUpdateBody } from "@/components/updates/DeployUpdateBody";
import { dedupeDeployItems } from "@/lib/deploy-update-items";
import type { SiteUpdate } from "@/lib/site-updates";

type UpdateCardProps = {
  update: SiteUpdate;
  formattedDate: string;
};

function deploySummary(update: SiteUpdate): string {
  if (/^One improvement in this release\.?$/.test(update.summary)) {
    return update.summary;
  }
  if (/^\d+ improvements in this release\.?$/.test(update.summary)) {
    return update.summary;
  }

  const body = Array.isArray(update.body) ? update.body : [];
  const count = dedupeDeployItems(body).length;
  if (count === 0) return "Improvements in this release.";
  if (count === 1) return "One improvement in this release.";
  return `${count} improvements in this release.`;
}

export function UpdateCard({ update, formattedDate }: UpdateCardProps) {
  const isDeploy = update.source === "deploy";
  const body = Array.isArray(update.body) ? update.body : [];

  return (
    <ContentCard>
      <div className="flex flex-wrap items-center gap-2">
        <time
          dateTime={update.date}
          className="text-xs font-medium uppercase tracking-wider text-violet-400"
        >
          {formattedDate}
        </time>
        {isDeploy ? (
          <span className="rounded-full border border-zinc-700 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
            Release
          </span>
        ) : null}
      </div>
      <h2 className="mt-2 text-xl font-semibold text-white">{update.title}</h2>
      <p className="mt-3 text-sm leading-relaxed text-zinc-400">
        {isDeploy ? deploySummary(update) : update.summary}
      </p>

      {isDeploy ? (
        <DeployUpdateBody items={body} className="mt-4" />
      ) : (
        <div className="mt-4 space-y-3">
          {body.map((paragraph) => (
            <p key={paragraph} className="text-sm leading-relaxed text-zinc-300">
              {paragraph}
            </p>
          ))}
        </div>
      )}
    </ContentCard>
  );
}
