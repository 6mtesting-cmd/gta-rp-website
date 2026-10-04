import { getSupabase } from "./supabase";
import {
  GALLERY_BUCKET,
  galleryStoragePathFromUrl,
} from "./gallery-media-upload";

export const GALLERY_CATEGORIES = ["server", "departments", "community"] as const;
export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export const GALLERY_CATEGORY_LABELS: Record<GalleryCategory, string> = {
  server: "Server",
  departments: "Departments",
  community: "Community",
};

export type GalleryImage = {
  id: number;
  title: string;
  category: GalleryCategory;
  url: string;
  sortOrder: number;
  createdAt: string;
};

type GalleryImageRow = {
  id: number;
  title: string;
  category: string;
  url: string;
  sort_order: number;
  created_at: string;
};

function rowToGalleryImage(row: GalleryImageRow): GalleryImage {
  const category = GALLERY_CATEGORIES.includes(row.category as GalleryCategory)
    ? (row.category as GalleryCategory)
    : "community";

  return {
    id: row.id,
    title: row.title,
    category,
    url: row.url,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

const SELECT_COLUMNS =
  "id, title, category, url, sort_order, created_at";

export async function listGalleryImages(): Promise<GalleryImage[]> {
  if (
    !process.env.SUPABASE_URL ||
    !(process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY)
  ) {
    return [];
  }

  try {
    const { data, error } = await getSupabase()
      .from("gallery_images")
      .select(SELECT_COLUMNS)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) throw error;
    return ((data ?? []) as GalleryImageRow[]).map(rowToGalleryImage);
  } catch (error) {
    console.error("listGalleryImages failed:", error);
    return [];
  }
}

export async function createGalleryImage(input: {
  title: string;
  category: GalleryCategory;
  url: string;
  sortOrder?: number;
}): Promise<GalleryImage> {
  const { data, error } = await getSupabase()
    .from("gallery_images")
    .insert({
      title: input.title.trim(),
      category: input.category,
      url: input.url.trim(),
      sort_order: input.sortOrder ?? 0,
    })
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  return rowToGalleryImage(data as GalleryImageRow);
}

export async function deleteGalleryImage(id: number): Promise<void> {
  const supabase = getSupabase();
  const { data, error: lookupError } = await supabase
    .from("gallery_images")
    .select("url")
    .eq("id", id)
    .maybeSingle();

  if (lookupError) throw lookupError;
  if (!data) return;

  const storagePath = galleryStoragePathFromUrl((data as { url: string }).url);
  if (storagePath) {
    const { error: storageError } = await supabase.storage
      .from(GALLERY_BUCKET)
      .remove([storagePath]);
    if (storageError) throw storageError;
  }

  const { error } = await supabase
    .from("gallery_images")
    .delete()
    .eq("id", id);

  if (error) throw error;
}

export function parseGalleryCategory(value: unknown): GalleryCategory | null {
  if (typeof value !== "string") return null;
  return GALLERY_CATEGORIES.includes(value as GalleryCategory)
    ? (value as GalleryCategory)
    : null;
}
