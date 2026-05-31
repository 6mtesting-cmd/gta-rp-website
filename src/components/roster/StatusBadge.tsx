import { ROSTER_STATUS_LABELS, type RosterMemberStatus } from "@/lib/roster-types";

const STATUS_CLASSES: Record<RosterMemberStatus, string> = {
  active: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  loa: "text-amber-400 border-amber-500/30 bg-amber-500/10",
  inactive: "text-zinc-400 border-zinc-500/30 bg-zinc-500/10",
  suspended: "text-red-400 border-red-500/30 bg-red-500/10",
};

type StatusBadgeProps = {
  status: RosterMemberStatus;
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_CLASSES[status]}`}
    >
      {ROSTER_STATUS_LABELS[status]}
    </span>
  );
}
