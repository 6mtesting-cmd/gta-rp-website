import { getSupabase, isSupabaseConfigured } from "./supabase";
import {
  LISTING_KINDS,
  parseListingKind,
  parseListingStatus,
  type Listing,
  type ListingKind,
  type ListingStatus,
} from "./listings";

type ListingRow = {
  id: number;
  kind: string;
  slug: string;
  name: string;
  location: string | null;
  summary: string;
  description: string;
  price: string | null;
  status: string;
  image_url: string | null;
  sort_order: number;
};

const SELECT_COLUMNS =
  "id, kind, slug, name, location, summary, description, price, status, image_url, sort_order";

function rowToListing(row: ListingRow): Listing | null {
  const kind = parseListingKind(row.kind);
  const status = parseListingStatus(row.status);
  if (!kind || !status) return null;

  return {
    id: row.id,
    kind,
    slug: row.slug,
    name: row.name,
    location: row.location,
    summary: row.summary,
    description: row.description,
    price: row.price,
    status,
    imageUrl: row.image_url,
    sortOrder: row.sort_order,
  };
}

function slugifyName(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "listing";
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export type ListingInput = {
  kind: ListingKind;
  name: string;
  location?: string | null;
  summary: string;
  description: string;
  price?: string | null;
  status: ListingStatus;
  imageUrl?: string | null;
  sortOrder?: number;
};

export async function listListings(kind?: ListingKind): Promise<Listing[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    let query = getSupabase()
      .from("listings")
      .select(SELECT_COLUMNS)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (kind) query = query.eq("kind", kind);

    const { data, error } = await query;
    if (error) throw error;

    return ((data ?? []) as ListingRow[])
      .map(rowToListing)
      .filter((listing): listing is Listing => listing !== null);
  } catch (error) {
    console.error("listListings failed:", error);
    return [];
  }
}

export async function getListingBySlug(
  kind: ListingKind,
  slug: string,
): Promise<Listing | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const { data, error } = await getSupabase()
      .from("listings")
      .select(SELECT_COLUMNS)
      .eq("kind", kind)
      .eq("slug", slug)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return rowToListing(data as ListingRow);
  } catch (error) {
    console.error("getListingBySlug failed:", error);
    return null;
  }
}

export async function createListing(input: ListingInput): Promise<Listing> {
  const name = input.name.trim();
  const summary = input.summary.trim();
  const description = input.description.trim();

  if (!LISTING_KINDS.includes(input.kind)) {
    throw new Error("Choose real estate or business.");
  }
  if (!name || !summary) {
    throw new Error("Name and summary are required.");
  }

  const slug = `${slugifyName(name)}-${Date.now()}`;

  const { data, error } = await getSupabase()
    .from("listings")
    .insert({
      kind: input.kind,
      slug,
      name,
      location: normalizeOptionalText(input.location),
      summary,
      description,
      price: normalizeOptionalText(input.price),
      status: input.status,
      image_url: normalizeOptionalText(input.imageUrl),
      sort_order: Number.isFinite(input.sortOrder) ? input.sortOrder : 0,
      updated_at: new Date().toISOString(),
    })
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  const listing = rowToListing(data as ListingRow);
  if (!listing) throw new Error("Failed to create listing.");
  return listing;
}

export async function updateListing(
  id: number,
  input: ListingInput,
): Promise<Listing> {
  const name = input.name.trim();
  const summary = input.summary.trim();
  const description = input.description.trim();

  if (!LISTING_KINDS.includes(input.kind)) {
    throw new Error("Choose real estate or business.");
  }
  if (!name || !summary) {
    throw new Error("Name and summary are required.");
  }

  const { data, error } = await getSupabase()
    .from("listings")
    .update({
      kind: input.kind,
      name,
      location: normalizeOptionalText(input.location),
      summary,
      description,
      price: normalizeOptionalText(input.price),
      status: input.status,
      image_url: normalizeOptionalText(input.imageUrl),
      sort_order: Number.isFinite(input.sortOrder) ? input.sortOrder : 0,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  const listing = rowToListing(data as ListingRow);
  if (!listing) throw new Error("Failed to update listing.");
  return listing;
}

export async function deleteListing(id: number): Promise<void> {
  const { error } = await getSupabase().from("listings").delete().eq("id", id);
  if (error) throw error;
}
