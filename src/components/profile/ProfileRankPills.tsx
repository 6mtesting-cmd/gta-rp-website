import { cn } from "@/lib/cn";
import { roleColorPillStyle } from "@/lib/discord-role-colors";
import type { LeadershipLabel } from "@/lib/profile-leadership";
import type { ProfileRank } from "@/lib/profile-types";
import { rolePillClasses, type StaffRole } from "@/lib/roles";

type ProfileRankPillsProps = {
  staffRole: StaffRole | null;
  staffRank: ProfileRank | null;
  leoRank: ProfileRank | null;
  dojRank: ProfileRank | null;
  leadershipLabels?: LeadershipLabel[];
  className?: string;
};

type RankPillProps = {
  team: "Staff" | "LEO" | "DOJ";
  rank: ProfileRank;
};

const TEAM_ACCENTS: Record<RankPillProps["team"], string> = {
  Staff: "border-violet-500/25 bg-violet-500/[0.06]",
  LEO: "border-sky-500/25 bg-sky-500/[0.06]",
  DOJ: "border-amber-500/25 bg-amber-500/[0.06]",
};

const LEADERSHIP_FALLBACK_CLASSES: Record<LeadershipLabel, string> = {
  Founder: rolePillClasses("FOUNDER"),
  "Co-Founder": rolePillClasses("CO_FOUNDER"),
};

function RankPill({ team, rank }: RankPillProps) {
  const colorStyle = roleColorPillStyle(rank.color);

  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium",
        colorStyle ? null : TEAM_ACCENTS[team],
      )}
      style={colorStyle}
      suppressHydrationWarning
    >
      {rank.name}
    </span>
  );
}

function LeadershipPill({
  label,
  color,
}: {
  label: LeadershipLabel;
  color: string | null;
}) {
  const colorStyle = roleColorPillStyle(color);
  const isFounder = label === "Founder";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        colorStyle ? null : LEADERSHIP_FALLBACK_CLASSES[label],
        isFounder && !colorStyle
          ? "shadow-[0_0_12px_rgba(251,191,36,0.15)]"
          : null,
      )}
      style={colorStyle}
      suppressHydrationWarning
    >
      {isFounder ? (
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className="h-3 w-3 shrink-0 opacity-90"
          fill="currentColor"
        >
          <path d="M2.5 15h15v1.5a.75.75 0 0 1-.75.75H3.25a.75.75 0 0 1-.75-.75V15Zm1.35-2.2 1.45-5.8 2.55 2.55L10 4.5l2.05 4.05 2.55-2.55 1.45 5.8H3.85Z" />
        </svg>
      ) : null}
      {label}
    </span>
  );
}

export function ProfileRankPills({
  staffRole,
  staffRank,
  leoRank,
  dojRank,
  leadershipLabels = [],
  className,
}: ProfileRankPillsProps) {
  const showGenericStaffRank =
    staffRank !== null && staffRole !== null && !leadershipLabels.length;

  if (
    leadershipLabels.length === 0 &&
    !showGenericStaffRank &&
    !leoRank &&
    !dojRank
  ) {
    return (
      <span
        className={cn(
          "inline-flex rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs font-medium text-zinc-400",
          className,
        )}
      >
        Member
      </span>
    );
  }

  const leadershipColor = staffRank?.color ?? null;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {leadershipLabels.map((label) => (
        <LeadershipPill
          key={label}
          label={label}
          color={leadershipColor}
        />
      ))}
      {showGenericStaffRank ? (
        <RankPill team="Staff" rank={staffRank} />
      ) : null}
      {leoRank ? <RankPill team="LEO" rank={leoRank} /> : null}
      {dojRank ? <RankPill team="DOJ" rank={dojRank} /> : null}
    </div>
  );
}

export function profileRankRingColor(
  staffRank: ProfileRank | null,
  leoRank: ProfileRank | null,
  dojRank: ProfileRank | null,
  fallback: string | null,
): string | null {
  return staffRank?.color ?? leoRank?.color ?? dojRank?.color ?? fallback;
}
