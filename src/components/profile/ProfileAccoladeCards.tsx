import { cn } from "@/lib/cn";
import {
  isFounderExclusiveAccolade,
  isRedactedAccolade,
  manualAccoladeDescription,
  sortAccoladesForDisplay,
} from "@/lib/manual-accolades";
import type { ProfileBadge } from "@/lib/profile-types";

type ProfileAccoladeCardsProps = {
  badges: ProfileBadge[];
  className?: string;
};

function RedactedAccoladeTitle() {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-block h-2.5 w-14 rounded-sm bg-black" aria-hidden />
        <span className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">
          Redacted
        </span>
        <span className="inline-block h-2.5 w-14 rounded-sm bg-black" aria-hidden />
      </div>
      <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-600">
        Designation: ████████████
      </p>
    </div>
  );
}

function accoladeMeta(badge: ProfileBadge): { subtitle: string; accent: string } {
  if (badge.kind === "classified" || isRedactedAccolade(badge.label)) {
    return {
      subtitle: "Compartment: [ CLASSIFIED ]",
      accent:
        "border-zinc-700/50 bg-gradient-to-r from-black/80 to-zinc-900/80 text-zinc-400",
    };
  }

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
  if (badge.kind === "classified" || isRedactedAccolade(badge.label)) {
    return (
      <span
        aria-hidden
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-black font-mono text-[10px] font-bold tracking-tighter text-zinc-600"
      >
        ██
      </span>
    );
  }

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
  // Staff tier is shown as the live Discord role under the profile name.
  return badges.filter((badge) => badge.kind !== "role");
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
        const isRedacted =
          badge.kind === "classified" || isRedactedAccolade(badge.label);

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
              {isRedacted ? (
                <RedactedAccoladeTitle />
              ) : (
                <>
                  <p className="truncate text-sm font-semibold text-white">
                    {badge.label}
                  </p>
                  <p className="text-xs text-zinc-500">{meta.subtitle}</p>
                </>
              )}
              {isRedacted ? (
                <p className="mt-1 text-xs text-zinc-600">{meta.subtitle}</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
