"use client";

import type { ProfileCompleteness as ProfileCompletenessData } from "@/lib/profile-completeness";
import { ContentCard } from "@/components/layout/ContentCard";
import { cn } from "@/lib/cn";

type ProfileCompletenessProps = {
  data: ProfileCompletenessData;
  onEditProfile?: () => void;
};

export function ProfileCompleteness({ data }: ProfileCompletenessProps) {
  if (data.percent >= 100) return null;

  const incomplete = data.items.filter((item) => !item.done);

  return (
    <ContentCard className="p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-violet-400">
            Complete your profile
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {data.completed} of {data.total} steps done
          </p>
        </div>
        <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-xs font-semibold text-violet-200">
          {data.percent}%
        </span>
      </div>

      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.06]"
        role="progressbar"
        aria-valuenow={data.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Profile completeness"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 transition-all"
          style={{ width: `${data.percent}%` }}
        />
      </div>

      <ul className="mt-4 space-y-2">
        {incomplete.slice(0, 3).map((item) => (
          <li
            key={item.id}
            className="flex items-start gap-2 rounded-lg border border-border bg-white/[0.02] px-3 py-2"
          >
            <span
              className={cn(
                "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px]",
                item.done
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-zinc-600 text-zinc-500",
              )}
              aria-hidden
            >
              {item.done ? "✓" : ""}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-zinc-200">{item.label}</p>
              <p className="text-xs text-zinc-500">{item.hint}</p>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-xs text-zinc-500">
        Use Edit Profile to finish the remaining steps.
      </p>
    </ContentCard>
  );
}
