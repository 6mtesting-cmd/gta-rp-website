import type { EditableProfile } from "./profile-types";
import {
  DEFAULT_PROFILE_PRIVACY,
  type ProfilePrivacy,
} from "./profile-privacy";
import { isProfileAvatarStorageUrl } from "./profile-media-upload";
import {
  isValidProfileFrameId,
  isValidProfileThemeId,
} from "./profile-cosmetics";
import { containsProfanity } from "./profanity";

// Trusted hosts allowed for the user-supplied custom avatar (customImage).
// Kept tight so we don't proxy arbitrary remote images.
export const CUSTOM_IMAGE_WHITELIST: string[] = [
  "cdn.discordapp.com",
  "media.discordapp.net",
  "images-ext-1.discordapp.net",
  "i.imgur.com",
  "imgur.com",
];

const MAX_BIO_LENGTH = 500;
const MAX_COVER_IMAGE_LENGTH = 1000;

export function isValidHexColor(v: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(v);
}

export function isValidHttpsUrl(v: string): boolean {
  try {
    const url = new URL(v);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isAllowedCoverImageUrl(v: string): boolean {
  if (!isValidHttpsUrl(v)) return false;
  return true;
}

export function isWhitelistedImageUrl(v: string): boolean {
  try {
    const url = new URL(v);
    if (url.protocol !== "https:") return false;
    return CUSTOM_IMAGE_WHITELIST.includes(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function isAllowedCustomImageUrl(v: string): boolean {
  return isWhitelistedImageUrl(v) || isProfileAvatarStorageUrl(v);
}

type ValidationResult =
  | { ok: true; value: EditableProfile }
  | { ok: false; error: string };

// Validates a partial profile patch. Only keys present in the input are carried
// through to the result, so callers can do sparse updates.
export function validateEditableProfile(input: unknown): ValidationResult {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, error: "Invalid profile payload." };
  }

  const body = input as Record<string, unknown>;
  const value: EditableProfile = {};

  if ("bio" in body) {
    const raw = body.bio;
    if (raw === null) {
      value.bio = null;
    } else if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (trimmed.length === 0) {
        value.bio = null;
      } else if (trimmed.length > MAX_BIO_LENGTH) {
        return {
          ok: false,
          error: `Bio must be ${MAX_BIO_LENGTH} characters or fewer.`,
        };
      } else if (containsProfanity(trimmed)) {
        return { ok: false, error: "Please keep your bio respectful." };
      } else {
        value.bio = trimmed;
      }
    } else {
      return { ok: false, error: "Bio must be a string." };
    }
  }

  if ("coverColor" in body) {
    const raw = body.coverColor;
    if (raw === null) {
      value.coverColor = null;
    } else if (typeof raw === "string" && isValidHexColor(raw)) {
      value.coverColor = raw;
    } else {
      return { ok: false, error: "Cover color must be a #rrggbb hex value." };
    }
  }

  if ("coverImage" in body) {
    const raw = body.coverImage;
    if (raw === null) {
      value.coverImage = null;
    } else if (typeof raw === "string") {
      if (raw.length > MAX_COVER_IMAGE_LENGTH) {
        return { ok: false, error: "Cover image URL is too long." };
      }
      if (!isAllowedCoverImageUrl(raw)) {
        return { ok: false, error: "Cover image must be an https URL." };
      }
      value.coverImage = raw;
    } else {
      return { ok: false, error: "Cover image must be a URL." };
    }
  }

  if ("customImage" in body) {
    const raw = body.customImage;
    if (raw === null) {
      value.customImage = null;
    } else if (typeof raw === "string" && isAllowedCustomImageUrl(raw)) {
      value.customImage = raw;
    } else {
      return {
        ok: false,
        error: "Custom image must be uploaded or hosted on an approved image host.",
      };
    }
  }

  if ("profileFrameId" in body) {
    const raw = body.profileFrameId;
    if (raw === null) {
      value.profileFrameId = null;
    } else if (typeof raw === "string" && isValidProfileFrameId(raw)) {
      value.profileFrameId = raw;
    } else {
      return { ok: false, error: "Invalid profile frame selection." };
    }
  }

  if ("profileThemeId" in body) {
    const raw = body.profileThemeId;
    if (raw === null) {
      value.profileThemeId = null;
    } else if (typeof raw === "string" && isValidProfileThemeId(raw)) {
      value.profileThemeId = raw;
    } else {
      return { ok: false, error: "Invalid profile theme selection." };
    }
  }

  if ("privacy" in body) {
    const raw = body.privacy;
    if (raw === null || raw === undefined) {
      value.privacy = { ...DEFAULT_PROFILE_PRIVACY };
    } else if (typeof raw === "object" && !Array.isArray(raw)) {
      const privacy = raw as Record<string, unknown>;
      value.privacy = {
        showBio: privacy.showBio !== false,
        showFollowers: privacy.showFollowers !== false,
        showFollowing: privacy.showFollowing !== false,
        showActivity: privacy.showActivity !== false,
        showOnlineStatus: privacy.showOnlineStatus !== false,
      } satisfies ProfilePrivacy;
    } else {
      return { ok: false, error: "Privacy settings must be an object." };
    }
  }

  return { ok: true, value };
}
