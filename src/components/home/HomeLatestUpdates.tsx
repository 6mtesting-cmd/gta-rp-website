import Link from "next/link";

import { UpdateCard } from "@/components/updates/UpdateCard";
import { formatUpdateDate } from "@/lib/site-updates-merged";
import type { SiteUpdate } from "@/lib/site-updates";

type HomeLatestUpdatesProps = {
  updates: SiteUpdate[];
};

export function HomeLatestUpdates({ updates }: HomeLatestUpdatesProps) {
  if (updates.length === 0) return null;

  return (
    <section>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Latest updates</h2>
          <p className="mt-1 text-sm text-zinc-400">
            News and milestones as we build toward launch.
          </p>
        </div>
        <Link
          href="/updates"
          className="text-sm font-semibold text-violet-300 transition hover:text-violet-200"
        >
          View all updates
        </Link>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {updates.map((update) => (
          <UpdateCard
            key={`${update.source ?? "seed"}-${update.slug}`}
            update={update}
            formattedDate={formatUpdateDate(update.date)}
          />
        ))}
      </div>
    </section>
  );
}
