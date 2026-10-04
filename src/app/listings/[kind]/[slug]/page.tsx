import Link from "next/link";
import { notFound } from "next/navigation";

import { ListingStatusBadge } from "@/components/listings/ListingStatusBadge";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  LISTING_KIND_LABEL,
  LISTING_KIND_SINGULAR,
  listingKindHref,
  parseListingKindPath,
} from "@/lib/listings";
import { getListingBySlug } from "@/lib/listings-store";
import { getSiteSettings } from "@/lib/settings-store";

export const dynamic = "force-dynamic";

type ListingDetailPageProps = {
  params: Promise<{ kind: string; slug: string }>;
};

export async function generateMetadata({ params }: ListingDetailPageProps) {
  const { kind: kindPath, slug } = await params;
  const kind = parseListingKindPath(kindPath);
  if (!kind) return { title: "Listing" };

  const listing = await getListingBySlug(kind, slug);
  if (!listing) return { title: "Listing" };

  return {
    title: listing.name,
    description: listing.summary,
  };
}

export default async function ListingDetailPage({
  params,
}: ListingDetailPageProps) {
  const { kind: kindPath, slug } = await params;
  const kind = parseListingKindPath(kindPath);
  if (!kind) notFound();

  const [listing, settings] = await Promise.all([
    getListingBySlug(kind, slug),
    getSiteSettings(),
  ]);
  if (!listing) notFound();

  return (
    <PageContainer size="narrow">
      <p className="text-sm text-zinc-500">
        <Link
          href={listingKindHref(kind)}
          className="text-violet-300 hover:text-violet-200"
        >
          {LISTING_KIND_LABEL[kind]}
        </Link>
      </p>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <PageHeader
          eyebrow={LISTING_KIND_SINGULAR[kind]}
          title={listing.name}
          description={listing.summary}
        />
        <ListingStatusBadge status={listing.status} className="mt-8" />
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface">
        {listing.imageUrl ? (
          <div className="relative aspect-[16/9] bg-black/20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={listing.imageUrl}
              alt={listing.name}
              className="h-full w-full object-cover"
            />
          </div>
        ) : null}
        <div className="p-6 sm:p-8">
          <dl className="grid gap-4 sm:grid-cols-2">
            {listing.location ? (
              <div>
                <dt className="text-xs uppercase tracking-wider text-zinc-500">
                  Location
                </dt>
                <dd className="mt-1 text-sm text-white">{listing.location}</dd>
              </div>
            ) : null}
            {listing.price ? (
              <div>
                <dt className="text-xs uppercase tracking-wider text-zinc-500">
                  Price
                </dt>
                <dd className="mt-1 text-sm text-white">{listing.price}</dd>
              </div>
            ) : null}
          </dl>
          {listing.description ? (
            <p className="mt-6 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
              {listing.description}
            </p>
          ) : null}
          <p className="mt-6 text-sm text-zinc-500">
            {listing.status === "available"
              ? "This listing is currently available. Ask staff in Discord if you want to claim it."
              : "This listing is currently unavailable."}
          </p>
          <a
            href={settings.discordInvite}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex rounded-xl bg-[#5865F2] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#4752C4]"
          >
            Ask in Discord
          </a>
        </div>
      </div>
    </PageContainer>
  );
}
