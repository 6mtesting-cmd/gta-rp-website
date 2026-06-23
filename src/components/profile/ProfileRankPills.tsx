import { cn } from "@/lib/cn";
import { roleColorPillStyle } from "@/lib/discord-role-colors";
import {
  MEMBER_RANK_EMOJI,
  resolveProfileRankEmoji,
} from "@/lib/profile-rank-emojis";
import type { ProfileRank } from "@/lib/profile-types";

type ProfileRankPillsProps = {
  staffRank: ProfileRank | null;
  leoRank: ProfileRank | null;
  dojRank: ProfileRank | null;
  electedOfficial?: ProfileRank | null;
  ogRank?: ProfileRank | null;
  className?: string;
};

type RankPillProps = {
  team: "Staff" | "LEO" | "DOJ" | "Elected";
  rank: ProfileRank;
};

const TEAM_ACCENTS: Record<RankPillProps["team"], string> = {
  Staff: "border-violet-500/25 bg-violet-500/[0.06]",
  LEO: "border-sky-500/25 bg-sky-500/[0.06]",
  DOJ: "border-amber-500/25 bg-amber-500/[0.06]",
  Elected: "border-rose-500/25 bg-rose-500/[0.06]",
};

function RankPill({ team, rank }: RankPillProps) {
  const colorStyle = roleColorPillStyle(rank.color);
  const emoji = resolveProfileRankEmoji(rank);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        colorStyle ? null : TEAM_ACCENTS[team],
      )}
      style={colorStyle}
      suppressHydrationWarning
    >
      {emoji ? (
        <span aria-hidden className="text-[0.85em] leading-none">
          {emoji}
        </span>
      ) : null}
      {rank.name}
    </span>
  );
}

export function ProfileRankPills({
  staffRank,
  leoRank,
  dojRank,
  electedOfficial = null,
  ogRank = null,
  className,
}: ProfileRankPillsProps) {
  if (!staffRank && !leoRank && !dojRank && !electedOfficial && !ogRank) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs font-medium text-zinc-400",
          className,
        )}
      >
        <span aria-hidden className="text-[0.85em] leading-none">
          {MEMBER_RANK_EMOJI}
        </span>
        Member
      </span>
    );
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {staffRank ? <RankPill team="Staff" rank={staffRank} /> : null}
      {leoRank ? <RankPill team="LEO" rank={leoRank} /> : null}
      {dojRank ? <RankPill team="DOJ" rank={dojRank} /> : null}
      {electedOfficial ? (
        <RankPill team="Elected" rank={electedOfficial} />
      ) : null}
      {ogRank ? <RankPill team="Staff" rank={ogRank} /> : null}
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
