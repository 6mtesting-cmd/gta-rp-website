"use client";

import { useMemo, useState } from "react";

import { ListingCard } from "@/components/listings/ListingCard";
import { cn } from "@/lib/cn";
import type { Listing, ListingStatus } from "@/lib/listings";

type StatusFilter = "all" | ListingStatus;

const FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "available", label: "Available" },
  { value: "unavailable", label: "Unavailable" },
];

type ListingGridProps = {
  listings: Listing[];
  emptyLabel: string;
};

export function ListingGrid({ listings, emptyLabel }: ListingGridProps) {
  const [filter, setFilter] = useState<StatusFilter>("all");

  const visible = useMemo(() => {
    if (filter === "all") return listings;
    return listings.filter((listing) => listing.status === filter);
  }, [filter, listings]);

  if (listings.length === 0) {
    return <p className="text-sm text-zinc-500">{emptyLabel}</p>;
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((option) => {
          const selected = filter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter(option.value)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium uppercase tracking-wider transition",
                selected
                  ? "border-violet-500/50 bg-violet-500/15 text-violet-200"
                  : "border-border bg-white/[0.03] text-zinc-400 hover:text-white",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-zinc-500">
          No listings match this filter.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {visible.map((listing) => (
            <li key={listing.id}>
              <ListingCard listing={listing} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
