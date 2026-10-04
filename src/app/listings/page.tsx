import Link from "next/link";

import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  LISTING_KIND_LABEL,
  LISTING_KINDS,
  listingKindHref,
  type ListingKind,
} from "@/lib/listings";
import { listListings } from "@/lib/listings-store";

export const metadata = {
  title: "City listings",
  description:
    "See which homes, properties, and businesses are available in Leonida State.",
};

export const dynamic = "force-dynamic";

const KIND_COPY: Record<ListingKind, string> = {
  real_estate:
    "Houses, apartments, and lots. Click a property to see if it is still available.",
  business:
    "Shops, offices, and venues. Click a business to see if it is still available.",
};

export default async function ListingsHubPage() {
  const listings = await listListings();

  return (
    <PageContainer>
      <PageHeader
        eyebrow="City"
        title="Real estate and businesses"
        description="Choose a category, then open a listing to see whether it is available."
      />

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {LISTING_KINDS.map((kind) => {
          const kindListings = listings.filter((listing) => listing.kind === kind);
          const availableCount = kindListings.filter(
            (listing) => listing.status === "available",
          ).length;

          return (
            <Link key={kind} href={listingKindHref(kind)} className="group block">
              <ContentCard className="h-full transition group-hover:border-white/25">
                <p className="text-xs font-medium uppercase tracking-wider text-violet-400">
                  {LISTING_KIND_LABEL[kind]}
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-white group-hover:text-violet-200">
                  Browse {LISTING_KIND_LABEL[kind].toLowerCase()}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                  {KIND_COPY[kind]}
                </p>
                <p className="mt-5 text-sm text-zinc-500">
                  {kindListings.length === 0
                    ? "No listings yet."
                    : `${availableCount} available · ${kindListings.length} total`}
                </p>
              </ContentCard>
            </Link>
          );
        })}
      </div>
    </PageContainer>
  );
}
