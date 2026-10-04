import { cn } from "@/lib/cn";
import {
  LISTING_STATUS_LABEL,
  type ListingStatus,
} from "@/lib/listings";

type ListingStatusBadgeProps = {
  status: ListingStatus;
  className?: string;
};

export function ListingStatusBadge({
  status,
  className,
}: ListingStatusBadgeProps) {
  const available = status === "available";

  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider",
        available
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
          : "border-zinc-500/40 bg-zinc-500/10 text-zinc-400",
        className,
      )}
    >
      {LISTING_STATUS_LABEL[status]}
    </span>
  );
}
