import {
  isAllowedProfileImageMimeType,
  uploadProfileMedia,
} from "@/lib/profile-media-upload";

export const GALLERY_BUCKET = "gallery-images";
export const MAX_GALLERY_BYTES = 15 * 1024 * 1024;

export function isGalleryStorageUrl(value: string): boolean {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  if (!supabaseUrl) return false;

  try {
    const base = new URL(supabaseUrl);
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === base.hostname &&
      url.pathname.startsWith(`/storage/v1/object/public/${GALLERY_BUCKET}/`)
    );
  } catch {
    return false;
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
