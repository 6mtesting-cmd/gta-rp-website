import { ContentCard } from "@/components/layout/ContentCard";
import { DeployUpdateBody } from "@/components/updates/DeployUpdateBody";
import type { SiteUpdate } from "@/lib/site-updates";

type UpdateCardProps = {
  update: SiteUpdate;
  formattedDate: string;
};

export function UpdateCard({ update, formattedDate }: UpdateCardProps) {
  const isDeploy = update.source === "deploy";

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
      <p className="mt-3 text-sm leading-relaxed text-zinc-400">{update.summary}</p>

      {isDeploy ? (
        <DeployUpdateBody items={update.body} className="mt-4" />
      ) : (
        <div className="mt-4 space-y-3">
          {update.body.map((paragraph) => (
            <p key={paragraph} className="text-sm leading-relaxed text-zinc-300">
              {paragraph}
            </p>
          ))}
        </div>
      )}
    </ContentCard>
  );
}
