import {
  isAllowedProfileImageMimeType,
  uploadProfileMedia,
} from "@/lib/profile-media-upload";

export const GALLERY_BUCKET = "gallery-images";
export const MAX_GALLERY_BYTES = 15 * 1024 * 1024;

export function isGalleryStorageUrl(value: string): boolean {
  return galleryStoragePathFromUrl(value) !== null;
}

export function galleryStoragePathFromUrl(value: string): string | null {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  if (!supabaseUrl) return null;

  try {
    const base = new URL(supabaseUrl);
    const url = new URL(value);
    const prefix = `/storage/v1/object/public/${GALLERY_BUCKET}/`;
    if (
      url.protocol !== "https:" ||
      url.hostname !== base.hostname ||
      !url.pathname.startsWith(prefix)
    ) {
      return null;
    }
    return decodeURIComponent(url.pathname.slice(prefix.length));
  } catch {
    return null;
  }
}

export async function uploadGalleryImage(file: File): Promise<string> {
  if (!isAllowedProfileImageMimeType(file.type)) {
    throw new Error("Gallery image must be a JPEG, PNG, WebP, or GIF.");
  }

  return uploadProfileMedia({
    bucket: GALLERY_BUCKET,
    discordId: "gallery",
    file,
    filenamePrefix: "image",
    maxBytes: MAX_GALLERY_BYTES,
    label: "Gallery image",
  });
}
