import type { CSSProperties } from "react";

import { cn } from "@/lib/cn";
import { roleColorPillStyle } from "@/lib/discord-role-colors";
import type { ProfileRank } from "@/lib/profile-types";

type ProfileRankPillsProps = {
  staffRank: ProfileRank | null;
  leoRank: ProfileRank | null;
  className?: string;
};

type RankPillProps = {
  team: "Staff" | "LEO";
  rank: ProfileRank;
};

const TEAM_ACCENTS: Record<RankPillProps["team"], string> = {
  Staff: "border-violet-500/25 bg-violet-500/[0.06]",
  LEO: "border-sky-500/25 bg-sky-500/[0.06]",
};

function RankPill({ team, rank }: RankPillProps) {
  const colorStyle = roleColorPillStyle(rank.color);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs",
        colorStyle ? null : TEAM_ACCENTS[team],
      )}
      style={colorStyle}
      suppressHydrationWarning
    >
      <span className="font-semibold uppercase tracking-wide opacity-70">
        {team}
      </span>
      <span className="font-medium">{rank.name}</span>
    </span>
  );
}

export function ProfileRankPills({
  staffRank,
  leoRank,
  className,
}: ProfileRankPillsProps) {
  if (!staffRank && !leoRank) {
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
      {staffRank ? <RankPill team="Staff" rank={staffRank} /> : null}
      {leoRank ? <RankPill team="LEO" rank={leoRank} /> : null}
    </div>
  );
}

export function profileRankRingColor(
  staffRank: ProfileRank | null,
  leoRank: ProfileRank | null,
  fallback: string | null,
): string | null {
  return staffRank?.color ?? leoRank?.color ?? fallback;
}
