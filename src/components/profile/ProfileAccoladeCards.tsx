import { cn } from "@/lib/cn";
import {
  isExampleOnlyAccolade,
  isFounderExclusiveAccolade,
  manualAccoladeDescription,
  sortAccoladesForDisplay,
} from "@/lib/manual-accolades";
import type { ProfileBadge } from "@/lib/profile-types";

type ProfileAccoladeCardsProps = {
  badges: ProfileBadge[];
  className?: string;
};

function formatGrantedDate(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return iso;
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function accoladeMeta(badge: ProfileBadge): { subtitle: string; accent: string } {
  if (badge.kind === "manual" && isFounderExclusiveAccolade(badge.label)) {
    return {
      subtitle: manualAccoladeDescription(badge.label) ?? "Leadership",
      accent:
        "border-amber-400/35 bg-gradient-to-r from-amber-500/[0.14] to-yellow-500/[0.08] text-amber-100",
    };
  }

  if (badge.kind === "manual") {
    return {
      subtitle: manualAccoladeDescription(badge.label) ?? "Staff recognition",
      accent: "border-cyan-500/25 bg-cyan-500/[0.07] text-cyan-100",
    };
  }

  if (badge.label === "Early Supporter") {
    return {
      subtitle: "Joined during the launch window",
      accent: "border-violet-500/25 bg-violet-500/[0.07] text-violet-100",
    };
  }

  if (badge.label === "Veteran") {
    return {
      subtitle: "In the Discord for 6+ months",
      accent: "border-emerald-500/25 bg-emerald-500/[0.07] text-emerald-100",
    };
  }

  return {
    subtitle: "Community milestone",
    accent: "border-fuchsia-500/25 bg-fuchsia-500/[0.07] text-fuchsia-100",
  };
}

function AccoladeIcon({ badge }: { badge: ProfileBadge }) {
  if (badge.kind === "manual" && isFounderExclusiveAccolade(badge.label)) {
    return (
      <span
        aria-hidden
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/20 text-sm text-amber-200"
      >
        ♛
      </span>
    );
  }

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

  if (badge.label === "Veteran") {
    return (
      <span
        aria-hidden
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-400/30 bg-emerald-500/15 text-sm text-emerald-200"
      >
        ◆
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
  return badges.filter(
    (badge) =>
      badge.kind !== "role" &&
      badge.kind !== "classified" &&
      !(badge.kind === "manual" && isExampleOnlyAccolade(badge.label)),
  );
}

export function ProfileAccoladeCards({
  badges,
  className,
}: ProfileAccoladeCardsProps) {
  const accolades = sortAccoladesForDisplay(filterAccoladeBadges(badges));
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
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {badge.label}
              </p>
              <p className="text-xs text-zinc-500">{meta.subtitle}</p>
              {badge.kind === "manual" &&
              (badge.grantedByName || badge.grantedAt) ? (
                <p className="mt-0.5 text-[11px] text-zinc-600">
                  {badge.grantedByName && badge.grantedAt
                    ? `Granted by ${badge.grantedByName} on ${formatGrantedDate(badge.grantedAt)}`
                    : badge.grantedByName
                      ? `Granted by ${badge.grantedByName}`
                      : badge.grantedAt
                        ? `Granted ${formatGrantedDate(badge.grantedAt)}`
                        : null}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
