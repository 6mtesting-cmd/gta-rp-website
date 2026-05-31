import { cn } from "@/lib/cn";
import type { ApplicationStatus } from "@/lib/application-types";

type ApplicationStatusBadgeProps = {
  status: ApplicationStatus;
  className?: string;
};

const STATUS_STYLES: Record<ApplicationStatus, string> = {
  pending: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
  under_review: "border-blue-500/30 bg-blue-500/10 text-blue-300",
  accepted: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  denied: "border-red-500/30 bg-red-500/10 text-red-300",
};

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: "Pending",
  under_review: "Under review",
  accepted: "Accepted",
  denied: "Denied",
};

export function ApplicationStatusBadge({
  status,
  className,
}: ApplicationStatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        STATUS_STYLES[status],
        className,
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
