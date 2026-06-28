import Link from "next/link";

import { cn } from "@/lib/cn";
import type { ProfileActivityItem } from "@/lib/profile-activity";
import { formatDate } from "@/components/profile/format-date";

type ProfileActivityFeedProps = {
  items: ProfileActivityItem[];
  emptyLabel?: string;
};

export function ProfileActivityFeed({
  items,
  emptyLabel = "No recent activity yet.",
}: ProfileActivityFeedProps) {
  if (items.length === 0) {
    return <p className="text-sm text-zinc-500">{emptyLabel}</p>;
  }

  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const content = (
          <div className="flex items-start gap-3">
            <span
              className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
              aria-hidden
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm text-zinc-200">{item.message}</p>
              <p className="mt-0.5 text-xs text-zinc-500">
                {formatDate(item.createdAt)}
              </p>
            </div>
          </div>
        );

        return (
          <li
            key={item.id}
            className={cn(
              "rounded-xl border border-border bg-white/[0.03] p-4",
              item.href && "transition hover:border-white/20 hover:bg-white/[0.05]",
            )}
          >
            {item.href ? (
              <Link href={item.href} className="block">
                {content}
              </Link>
            ) : (
              content
            )}
          </li>
        );
      })}
    </ul>
  );
}
