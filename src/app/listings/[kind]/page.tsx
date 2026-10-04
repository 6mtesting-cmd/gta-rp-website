import Link from "next/link";
import { notFound } from "next/navigation";

import { ListingGrid } from "@/components/listings/ListingGrid";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  LISTING_KIND_LABEL,
  LISTING_KIND_SINGULAR,
  parseListingKindPath,
} from "@/lib/listings";
import { listListings } from "@/lib/listings-store";

export const dynamic = "force-dynamic";

type ListingKindPageProps = {
  params: Promise<{ kind: string }>;
};

export async function generateMetadata({ params }: ListingKindPageProps) {
  const { kind: kindPath } = await params;
  const kind = parseListingKindPath(kindPath);
  if (!kind) return { title: "Listings" };

  return {
    title: LISTING_KIND_LABEL[kind],
    description: `See which ${LISTING_KIND_LABEL[kind].toLowerCase()} are available in Leonida State.`,
  };
}

export default async function ListingKindPage({ params }: ListingKindPageProps) {
  const { kind: kindPath } = await params;
  const kind = parseListingKindPath(kindPath);
  if (!kind) notFound();

  const listings = await listListings(kind);

  return (
    <PageContainer>
      <PageHeader
        eyebrow="City"
        title={LISTING_KIND_LABEL[kind]}
        description={`Open a ${LISTING_KIND_SINGULAR[kind].toLowerCase()} to see if it is available.`}
      />
      <p className="mt-4 text-sm text-zinc-500">
        <Link href="/listings" className="text-violet-300 hover:text-violet-200">
          All listings
        </Link>
      </p>
      <div className="mt-8">
        <ListingGrid
          listings={listings}
          emptyLabel={`No ${LISTING_KIND_LABEL[kind].toLowerCase()} listed yet. Check back soon.`}
        />
      </div>
    </PageContainer>
  );
}
