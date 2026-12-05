import { getSupabase } from "@/lib/supabase";

export const PROFILE_BANNER_BUCKET = "profile-banners";
export const PROFILE_AVATAR_BUCKET = "profile-avatars";

export const MAX_BANNER_BYTES = 15 * 1024 * 1024;
export const MAX_AVATAR_BYTES = 10 * 1024 * 1024;

export function formatMaxUploadSize(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return Number.isInteger(mb) ? `${mb} MB` : `${mb.toFixed(1)} MB`;
}

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const BUCKET_MIGRATIONS: Record<string, string> = {
  [PROFILE_BANNER_BUCKET]: "014_profile_banner_storage.sql",
  [PROFILE_AVATAR_BUCKET]: "015_profile_avatar_storage.sql",
};

export function isAllowedProfileImageMimeType(type: string): boolean {
  return ALLOWED_IMAGE_TYPES.has(type);
}

// Sniffs the real file type from its leading bytes (magic numbers), rather
// than trusting the browser-supplied `file.type`, which is just a client
// hint and can be spoofed to get an arbitrary blob stored with an image
// content-type/extension. Returns null when the bytes don't match any
// allowed image format.
export function sniffImageMimeType(bytes: Buffer): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return "image/gif";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export function isProfileMediaStorageUrl(
  value: string,
  bucket: string,
): boolean {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  if (!supabaseUrl) return false;

  try {
    const base = new URL(supabaseUrl);
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === base.hostname &&
      url.pathname.startsWith(`/storage/v1/object/public/${bucket}/`)
    );
  } catch {
    return false;
  }
}

export function isProfileBannerStorageUrl(value: string): boolean {
  return isProfileMediaStorageUrl(value, PROFILE_BANNER_BUCKET);
}

export function isProfileAvatarStorageUrl(value: string): boolean {
  return isProfileMediaStorageUrl(value, PROFILE_AVATAR_BUCKET);
}

type UploadProfileMediaOptions = {
  bucket: string;
  discordId: string;
  file: File;
  filenamePrefix: string;
  maxBytes: number;
  label: string;
};

export async function uploadProfileMedia({
  bucket,
  discordId,
  file,
  filenamePrefix,
  maxBytes,
  label,
}: UploadProfileMediaOptions): Promise<string> {
  if (!isAllowedProfileImageMimeType(file.type)) {
    throw new Error(`${label} must be a JPEG, PNG, WebP, or GIF image.`);
  }
  if (file.size > maxBytes) {
    throw new Error(
      `${label} must be ${formatMaxUploadSize(maxBytes)} or smaller.`,
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const sniffed = sniffImageMimeType(buffer);
  if (!sniffed || !isAllowedProfileImageMimeType(sniffed)) {
    throw new Error(
      `${label} doesn't look like a valid image file. Try a different JPEG, PNG, WebP, or GIF.`,
    );
  }

  // Store using the format we actually detected, not the (spoofable) claimed
  // type — keeps the stored content-type/extension honest.
  const ext = EXT_BY_TYPE[sniffed] ?? "jpg";
  const path = `${discordId}/${filenamePrefix}-${Date.now()}.${ext}`;
  const supabase = getSupabase();

  const { error } = await supabase.storage.from(bucket).upload(path, buffer, {
    contentType: sniffed,
    upsert: false,
  });

  if (error) {
    if (error.message.toLowerCase().includes("bucket not found")) {
      throw new Error(
        `${label} uploads are not set up yet. Run supabase/migrations/${BUCKET_MIGRATIONS[bucket] ?? "profile storage migration"}.`,
      );
    }
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadProfileBanner(
  discordId: string,
  file: File,
): Promise<string> {
  return uploadProfileMedia({
    bucket: PROFILE_BANNER_BUCKET,
    discordId,
    file,
    filenamePrefix: "banner",
    maxBytes: MAX_BANNER_BYTES,
    label: "Banner",
  });
}

export async function uploadProfileAvatar(
  discordId: string,
  file: File,
): Promise<string> {
  return uploadProfileMedia({
    bucket: PROFILE_AVATAR_BUCKET,
    discordId,
    file,
    filenamePrefix: "avatar",
    maxBytes: MAX_AVATAR_BYTES,
    label: "Avatar",
  });
}
