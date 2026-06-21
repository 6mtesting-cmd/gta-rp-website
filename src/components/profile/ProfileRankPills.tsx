import { cn } from "@/lib/cn";
import { roleColorPillStyle } from "@/lib/discord-role-colors";
import type { ProfileRank } from "@/lib/profile-types";

type ProfileRankPillsProps = {
  staffRank: ProfileRank | null;
  leoRank: ProfileRank | null;
  dojRank: ProfileRank | null;
  isClassified?: boolean;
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

export function ClassifiedPill({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-zinc-700/60 bg-black/90 px-2.5 py-0.5",
        className,
      )}
      title="Compartment: [ CLASSIFIED ]"
    >
      <span className="inline-block h-1.5 w-5 rounded-sm bg-black" aria-hidden />
      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
        Redacted
      </span>
      <span className="inline-block h-1.5 w-5 rounded-sm bg-black" aria-hidden />
    </span>
  );
}

export function ProfileRankPills({
  staffRank,
  leoRank,
  dojRank,
  isClassified = false,
  className,
}: ProfileRankPillsProps) {
  const hasRank = Boolean(staffRank || leoRank || dojRank);

  if (!hasRank && !isClassified) {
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

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {!hasRank ? (
        <span className="inline-flex rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs font-medium text-zinc-400">
          Member
        </span>
      ) : null}
      {staffRank ? <RankPill team="Staff" rank={staffRank} /> : null}
      {leoRank ? <RankPill team="LEO" rank={leoRank} /> : null}
      {dojRank ? <RankPill team="DOJ" rank={dojRank} /> : null}
      {isClassified ? <ClassifiedPill /> : null}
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
