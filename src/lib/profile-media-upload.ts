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
  filenamePrefix: "banner" | "avatar";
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

  const ext = EXT_BY_TYPE[file.type] ?? "jpg";
  const path = `${discordId}/${filenamePrefix}-${Date.now()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const supabase = getSupabase();

  const { error } = await supabase.storage.from(bucket).upload(path, buffer, {
    contentType: file.type,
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
