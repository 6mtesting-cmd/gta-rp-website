import { cn } from "@/lib/cn";
import type { ProfileBadge } from "@/lib/profile-types";

type ProfileBadgesProps = {
  badges: ProfileBadge[];
  className?: string;
};

export function ProfileBadges({ badges, className }: ProfileBadgesProps) {
  if (badges.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {badges.map((badge, index) => {
        if (badge.kind === "role" && badge.color) {
          return (
            <span
              key={`${badge.label}-${index}`}
              className="inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium"
              style={
                {
                  "--badge-color": badge.color,
                  color: "var(--badge-color)",
                  borderColor:
                    "color-mix(in srgb, var(--badge-color) 33%, transparent)",
                  backgroundColor:
                    "color-mix(in srgb, var(--badge-color) 8%, transparent)",
                } as React.CSSProperties
              }
              suppressHydrationWarning
            >
              {badge.label}
            </span>
          );
        }

        if (badge.kind === "computed") {
          return (
            <span
              key={`${badge.label}-${index}`}
              className="inline-flex items-center gap-1 rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-xs font-medium text-violet-200"
            >
              <span aria-hidden>★</span>
              {badge.label}
            </span>
          );
        }

        return (
          <span
            key={`${badge.label}-${index}`}
            className="inline-flex rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs font-medium text-zinc-200"
          >
            {badge.label}
          </span>
        );
      })}
    </div>
  );
}
