import Link from "next/link";

import { ListingStatusBadge } from "@/components/listings/ListingStatusBadge";
import { listingHref, type Listing } from "@/lib/listings";

type ListingCardProps = {
  listing: Listing;
};

export function ListingCard({ listing }: ListingCardProps) {
  return (
    <Link href={listingHref(listing)} className="group block h-full">
      <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface transition group-hover:border-white/25">
        {listing.imageUrl ? (
          <div className="relative aspect-[16/10] bg-black/20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={listing.imageUrl}
              alt=""
              className="h-full w-full object-cover"
            />
          </div>
        ) : null}
        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="text-lg font-semibold text-white group-hover:text-violet-200">
              {listing.name}
            </h2>
            <ListingStatusBadge status={listing.status} />
          </div>
          {listing.location ? (
            <p className="mt-1 text-xs uppercase tracking-wider text-zinc-500">
              {listing.location}
            </p>
          ) : null}
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">
            {listing.summary}
          </p>
          {listing.price ? (
            <p className="mt-4 text-sm font-medium text-violet-200">
              {listing.price}
            </p>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
