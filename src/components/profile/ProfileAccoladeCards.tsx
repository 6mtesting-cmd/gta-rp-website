import { cn } from "@/lib/cn";
import type { ProfileBadge } from "@/lib/profile-types";

type ProfileAccoladeCardsProps = {
  badges: ProfileBadge[];
  className?: string;
};

function accoladeMeta(badge: ProfileBadge): { subtitle: string; accent: string } {
  if (badge.kind === "manual") {
    return {
      subtitle: "Staff recognition",
      accent: "border-cyan-500/25 bg-cyan-500/[0.07] text-cyan-100",
    };
  }

  if (badge.label === "Early Adopter") {
    return {
      subtitle: "Joined during launch",
      accent: "border-violet-500/25 bg-violet-500/[0.07] text-violet-100",
    };
  }

  return {
    subtitle: "Community milestone",
    accent: "border-fuchsia-500/25 bg-fuchsia-500/[0.07] text-fuchsia-100",
  };
}

function AccoladeIcon({ badge }: { badge: ProfileBadge }) {
  if (badge.kind === "manual") {
    return (
      <span
        aria-hidden
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/15 text-sm text-cyan-200"
      >
        ✦
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-violet-400/30 bg-violet-500/15 text-sm text-violet-200"
    >
      ★
    </span>
  );
}

export function filterAccoladeBadges(badges: ProfileBadge[]): ProfileBadge[] {
  // Staff tier is shown as the live Discord role under the profile name.
  return badges.filter((badge) => badge.kind !== "role");
}

export function ProfileAccoladeCards({
  badges,
  className,
}: ProfileAccoladeCardsProps) {
  const accolades = filterAccoladeBadges(badges);
  if (accolades.length === 0) return null;

  return (
    <ul className={cn("mt-3 space-y-2", className)}>
      {accolades.map((badge, index) => {
        const meta = accoladeMeta(badge);
        return (
          <li
            key={badge.id ?? `${badge.label}-${index}`}
            className={cn(
              "flex items-center gap-3 rounded-xl border px-3 py-2.5",
              meta.accent,
            )}
          >
            <AccoladeIcon badge={badge} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {badge.label}
              </p>
              <p className="text-xs text-zinc-500">{meta.subtitle}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
