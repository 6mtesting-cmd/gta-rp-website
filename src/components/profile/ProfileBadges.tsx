import { cn } from "@/lib/cn";
import type { ProfileBadge } from "@/lib/profile-types";
import { rolePillClasses } from "@/lib/roles";

type ProfileBadgesProps = {
  badges: ProfileBadge[];
  className?: string;
};

function FounderBadge({ label }: { label: string }) {
  return (
    <span className="founder-badge inline-flex items-center gap-1.5 rounded-full border border-amber-400/55 bg-gradient-to-r from-amber-500/25 via-yellow-400/15 to-amber-600/25 px-3 py-1 text-xs font-semibold tracking-wide shadow-amber-500/20">
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        className="h-3.5 w-3.5 shrink-0 text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]"
        fill="currentColor"
      >
        <path d="M2.5 15h15v1.5a.75.75 0 0 1-.75.75H3.25a.75.75 0 0 1-.75-.75V15Zm1.35-2.2 1.45-5.8 2.55 2.55L10 4.5l2.05 4.05 2.55-2.55 1.45 5.8H3.85Z" />
      </svg>
      <span className="founder-badge-text bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-200 bg-clip-text text-transparent">
        {label}
      </span>
    </span>
  );
}

export function ProfileBadges({ badges, className }: ProfileBadgesProps) {
  if (badges.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {badges.map((badge, index) => {
        if (badge.kind === "role" && badge.role === "FOUNDER") {
          return (
            <FounderBadge key={`${badge.label}-${index}`} label={badge.label} />
          );
        }

        if (badge.kind === "role" && badge.role) {
          return (
            <span
              key={`${badge.label}-${index}`}
              className={cn(
                "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium",
                rolePillClasses(badge.role),
              )}
            >
              {badge.label}
            </span>
          );
        }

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

        if (badge.kind === "manual") {
          return (
            <span
              key={badge.id ?? `${badge.label}-${index}`}
              className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-xs font-medium text-cyan-100"
            >
              <span aria-hidden>✦</span>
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
