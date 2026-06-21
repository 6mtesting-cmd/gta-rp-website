import { cn } from "@/lib/cn";
import type { CourtAppealStatus, CourtCaseStatus } from "@/lib/court-types";

type CourtStatusBadgeProps = {
  status: CourtCaseStatus | CourtAppealStatus;
  className?: string;
};

const STATUS_STYLES: Record<string, string> = {
  active: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
  appeal_pending: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  appeal_granted: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  expunged: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  sealed: "border-violet-500/30 bg-violet-500/10 text-violet-300",
  pending: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  granted: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  denied: "border-red-500/30 bg-red-500/10 text-red-300",
};

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  appeal_pending: "Appeal pending",
  appeal_granted: "Appeal granted",
  expunged: "Expunged",
  sealed: "Sealed",
  pending: "Pending",
  granted: "Granted",
  denied: "Denied",
};

export function CourtStatusBadge({ status, className }: CourtStatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        STATUS_STYLES[status] ?? STATUS_STYLES.active,
        className,
      )}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
