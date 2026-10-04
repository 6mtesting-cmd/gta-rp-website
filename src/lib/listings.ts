export const LISTING_KINDS = ["real_estate", "business"] as const;
export type ListingKind = (typeof LISTING_KINDS)[number];

export const LISTING_STATUSES = ["available", "unavailable"] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const LISTING_KIND_PATH: Record<ListingKind, string> = {
  real_estate: "real-estate",
  business: "businesses",
};

export const LISTING_KIND_LABEL: Record<ListingKind, string> = {
  real_estate: "Real estate",
  business: "Businesses",
};

export const LISTING_KIND_SINGULAR: Record<ListingKind, string> = {
  real_estate: "Property",
  business: "Business",
};

export const LISTING_STATUS_LABEL: Record<ListingStatus, string> = {
  available: "Available",
  unavailable: "Unavailable",
};

export type Listing = {
  id: number;
  kind: ListingKind;
  slug: string;
  name: string;
  location: string | null;
  summary: string;
  description: string;
  price: string | null;
  status: ListingStatus;
  imageUrl: string | null;
  sortOrder: number;
};

export function parseListingKind(value: unknown): ListingKind | null {
  return LISTING_KINDS.includes(value as ListingKind)
    ? (value as ListingKind)
    : null;
}

export function parseListingKindPath(value: string): ListingKind | null {
  if (value === "real-estate") return "real_estate";
  if (value === "businesses") return "business";
  return null;
}

export function parseListingStatus(value: unknown): ListingStatus | null {
  return LISTING_STATUSES.includes(value as ListingStatus)
    ? (value as ListingStatus)
    : null;
}

export function listingHref(listing: Pick<Listing, "kind" | "slug">): string {
  return `/listings/${LISTING_KIND_PATH[listing.kind]}/${listing.slug}`;
}

export function listingKindHref(kind: ListingKind): string {
  return `/listings/${LISTING_KIND_PATH[kind]}`;
}
