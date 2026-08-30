"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import type { EditableProfile, ProfileData } from "@/lib/profile-types";
import type { ProfilePrivacy } from "@/lib/profile-privacy";
import { ProfileCosmeticPicker } from "@/components/profile/ProfileCosmeticPicker";
import { ProfileCosmeticPreview } from "@/components/profile/ProfileCosmeticPreview";
import {
  buildProfileCosmeticPatch,
  frameUnlockHint,
  getAllFrames,
  getAllThemes,
  themeUnlockHint,
  type ProfileFrameId,
  type ProfileThemeId,
} from "@/lib/profile-cosmetics";
import { cn } from "@/lib/cn";
import {
  formatMaxUploadSize,
  MAX_AVATAR_BYTES,
  MAX_BANNER_BYTES,
} from "@/lib/profile-media-upload";
import { RECOMMENDED_BANNER_SIZE } from "@/lib/profile-image-display";

type EditProfileButtonProps = {
  profile: ProfileData;
};

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const DEFAULT_BANNER_COLOR = "#7c3aed";
const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/gif";

function normalizeHex(value: string): string | null {
  const trimmed = value.trim();
  if (!HEX_RE.test(trimmed)) return null;
  return trimmed.toLowerCase();
}

function hexForColorInput(value: string): string {
  return normalizeHex(value) ?? DEFAULT_BANNER_COLOR;
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function EditProfileButton({ profile }: EditProfileButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-xl border border-border bg-white/[0.06] px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
      >
        Edit Profile
      </button>
      {open ? (
        <EditProfileDialog profile={profile} onClose={() => setOpen(false)} />
      ) : null}
    </>
  );
}

type EditProfileDialogProps = {
  profile: ProfileData;
  onClose: () => void;
};

function EditProfileDialog({ profile, onClose }: EditProfileDialogProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [bio, setBio] = useState(profile.bio ?? "");
  const [coverColor, setCoverColor] = useState(profile.coverColor ?? "");
  const [coverImage, setCoverImage] = useState(profile.coverImage ?? "");
  const [customImage, setCustomImage] = useState(profile.customImage ?? "");
  const [profileFrameId, setProfileFrameId] = useState<ProfileFrameId>(
    profile.profileFrameId ?? profile.frame.id,
  );
  const [profileThemeId, setProfileThemeId] = useState<ProfileThemeId>(
    profile.profileThemeId ?? profile.theme.id,
  );
  const [privacy, setPrivacy] = useState<ProfilePrivacy>(profile.privacy);
  const [saving, setSaving] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [bannerPreview, setBannerPreview] = useState<string | null>(
    profile.coverImage ?? profile.bannerImage ?? null,
  );
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    profile.customImage ?? profile.image ?? null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (bannerPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(bannerPreview);
      }
      if (avatarPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [bannerPreview, avatarPreview]);

  function buildChangedFields(): EditableProfile | { error: string } {
    const next: EditableProfile = {};

    const trimmedBio = bio.trim();
    if ((profile.bio ?? "") !== trimmedBio) {
      next.bio = trimmedBio === "" ? null : trimmedBio;
    }

    const trimmedColor = coverColor.trim();
    if ((profile.coverColor ?? "") !== trimmedColor) {
      if (trimmedColor !== "" && !normalizeHex(trimmedColor)) {
        return { error: "Banner color must be a hex value like #7c3aed." };
      }
      next.coverColor = trimmedColor === "" ? null : normalizeHex(trimmedColor);
    }

    const trimmedCover = coverImage.trim();
    if ((profile.coverImage ?? "") !== trimmedCover) {
      if (trimmedCover !== "" && !isHttpsUrl(trimmedCover)) {
        return { error: "Banner image must be uploaded from your device." };
      }
      next.coverImage = trimmedCover === "" ? null : trimmedCover;
    }

    const trimmedAvatar = customImage.trim();
    if ((profile.customImage ?? "") !== trimmedAvatar) {
      if (trimmedAvatar !== "" && !isHttpsUrl(trimmedAvatar)) {
        return { error: "Avatar must be uploaded from your device." };
      }
      next.customImage = trimmedAvatar === "" ? null : trimmedAvatar;
    }

    Object.assign(
      next,
      buildProfileCosmeticPatch(
        profileFrameId,
        profileThemeId,
        profile.profileFrameId,
        profile.profileThemeId,
      ),
    );

    const privacyChanged =
      privacy.showBio !== profile.privacy.showBio ||
      privacy.showFollowers !== profile.privacy.showFollowers ||
      privacy.showFollowing !== profile.privacy.showFollowing ||
      privacy.showActivity !== profile.privacy.showActivity ||
      privacy.showOnlineStatus !== profile.privacy.showOnlineStatus;

    if (privacyChanged) {
      next.privacy = privacy;
    }

    return next;
  }

  async function handleBannerUpload(file: File) {
    setError(null);

    if (bannerPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(bannerPreview);
    }

    const localPreview = URL.createObjectURL(file);
    setBannerPreview(localPreview);
    setUploadingBanner(true);

    try {
      const formData = new FormData();
      formData.append("banner", file);

      const response = await fetch("/api/profile/me/banner", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = (await response.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };

      if (!response.ok || !data.url) {
        throw new Error(data.error ?? "Could not upload banner image.");
      }

      URL.revokeObjectURL(localPreview);
      setCoverImage(data.url);
      setBannerPreview(data.url);
      router.refresh();
    } catch (uploadError) {
      URL.revokeObjectURL(localPreview);
      setBannerPreview(profile.coverImage ?? profile.bannerImage ?? null);
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Could not upload banner image.",
      );
    } finally {
      setUploadingBanner(false);
      if (bannerInputRef.current) {
        bannerInputRef.current.value = "";
      }
    }
  }

  function handleBannerFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    void handleBannerUpload(file);
  }

  function handleRemoveBanner() {
    setCoverImage("");
    if (bannerPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(bannerPreview);
    }
    setBannerPreview(profile.bannerImage ?? null);
    if (bannerInputRef.current) {
      bannerInputRef.current.value = "";
    }
  }

  async function handleAvatarUpload(file: File) {
    setError(null);

    if (avatarPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(avatarPreview);
    }

    const localPreview = URL.createObjectURL(file);
    setAvatarPreview(localPreview);
    setUploadingAvatar(true);

    try {
      const formData = new FormData();
      formData.append("avatar", file);

      const response = await fetch("/api/profile/me/avatar", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = (await response.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };

      if (!response.ok || !data.url) {
        throw new Error(data.error ?? "Could not upload avatar.");
      }

      URL.revokeObjectURL(localPreview);
      setCustomImage(data.url);
      setAvatarPreview(data.url);
      router.refresh();
    } catch (uploadError) {
      URL.revokeObjectURL(localPreview);
      setAvatarPreview(profile.customImage ?? profile.image ?? null);
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Could not upload avatar.",
      );
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) {
        avatarInputRef.current.value = "";
      }
    }
  }

  function handleAvatarFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    void handleAvatarUpload(file);
  }

  function handleRemoveAvatar() {
    setCustomImage("");
    if (avatarPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(avatarPreview);
    }
    setAvatarPreview(profile.image ?? null);
    if (avatarInputRef.current) {
      avatarInputRef.current.value = "";
    }
  }

  function handleColorPickerChange(event: React.ChangeEvent<HTMLInputElement>) {
    setCoverColor(event.target.value.toLowerCase());
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const result = buildChangedFields();
    if ("error" in result) {
      setError(result.error);
      return;
    }

    if (Object.keys(result).length === 0) {
      onClose();
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/profile/me", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Could not save your changes.");
      }
      router.refresh();
      onClose();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not save your changes.",
      );
    } finally {
      setSaving(false);
    }
  }

  const previewColor = normalizeHex(coverColor);
  const avatarSrc =
    avatarPreview ?? profile.effectiveAvatar;
  const activeBannerPreview =
    bannerPreview ??
    (coverImage.trim() || profile.coverImage || null);

  function renderFrameSwatch(frameId: ProfileFrameId) {
    return (
      <span
        className={cn(
          "inline-flex h-8 w-8 items-center justify-center rounded-full border-2 bg-zinc-900 text-[10px] font-bold uppercase",
          frameId === "none" && "border-white/20 text-zinc-500",
          frameId === "rank-ring" && "border-violet-400/70 text-violet-200",
          frameId === "staff-elite" && "border-violet-500 text-violet-200",
          frameId === "leo-badge" && "border-sky-400 text-sky-200",
          frameId === "og-wreath" && "border-emerald-400 text-emerald-200",
          frameId === "veteran-honor" && "border-emerald-500 text-emerald-100",
          frameId === "supporter" && "border-violet-300 text-violet-100",
          frameId === "founder-gold" && "border-amber-400 text-amber-200",
          frameId === "recognized" && "border-cyan-400 text-cyan-200",
          frameId === "doj-seal" && "border-indigo-400 text-indigo-200",
          frameId === "command-star" && "border-red-500 text-red-300",
          frameId === "classified-stamp" && "border-red-500 text-red-300",
        )}
      >
        {frameId === "none" ? "—" : "◉"}
      </span>
    );
  }

  function renderThemeSwatch(themeId: ProfileThemeId) {
    return (
      <span
        className={cn(
          "inline-block h-8 w-14 overflow-hidden rounded-md border border-white/10",
          themeId === "classic" && "bg-zinc-800",
          themeId === "aurora" && "bg-gradient-to-r from-violet-600/50 to-fuchsia-600/50",
          themeId === "neon-night" &&
            "bg-gradient-to-br from-sky-500/40 to-violet-700/40",
          themeId === "golden-hour" &&
            "bg-gradient-to-br from-amber-500/40 to-fuchsia-700/20",
          themeId === "royal" &&
            "bg-gradient-to-br from-violet-800/60 to-indigo-950/80",
          themeId === "doj-chamber" &&
            "bg-gradient-to-br from-slate-600/50 to-indigo-900/60",
          themeId === "ember-patrol" &&
            "bg-gradient-to-br from-orange-500/40 to-red-900/40",
          themeId === "midnight-classified" &&
            "bg-gradient-to-br from-red-950/70 to-zinc-950/90",
        )}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit profile"
    >
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
      />
      <div
        ref={dialogRef}
        className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-background p-6 shadow-2xl shadow-black/60 sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold text-white">Edit profile</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg px-2 py-1 text-zinc-400 transition hover:bg-white/5 hover:text-white"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <span className="text-sm font-medium text-zinc-300">Name</span>
            <p className="mt-1 rounded-lg border border-border bg-white/[0.03] px-3 py-2 text-sm text-zinc-400">
              {profile.name}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Name syncs from your Discord nickname.
            </p>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-zinc-300">Bio</span>
            <textarea
              value={bio}
              maxLength={500}
              rows={4}
              onChange={(event) => setBio(event.target.value)}
              className="mt-1 w-full resize-y rounded-lg border border-border bg-white/[0.03] px-3 py-2 text-sm text-white outline-none transition focus:border-violet-500/50"
              placeholder="Tell people a little about yourself."
            />
            <span className="mt-1 block text-right text-xs text-zinc-500">
              {bio.length}/500
            </span>
          </label>

          <div className="block">
            <span className="text-sm font-medium text-zinc-300">Banner color</span>
            <p className="mt-1 text-xs text-zinc-500">
              Used when you don&apos;t have a custom or Discord banner image.
            </p>
            <div className="mt-2 flex items-center gap-3">
              <input
                type="text"
                value={coverColor}
                onChange={(event) => setCoverColor(event.target.value)}
                placeholder={DEFAULT_BANNER_COLOR}
                className="w-full rounded-lg border border-border bg-white/[0.03] px-3 py-2 text-sm text-white outline-none transition focus:border-violet-500/50"
              />
              <label
                className="relative shrink-0"
                title="Pick banner color"
              >
                <span className="sr-only">Pick banner color</span>
                <input
                  type="color"
                  value={hexForColorInput(coverColor)}
                  onChange={handleColorPickerChange}
                  className="h-10 w-10 cursor-pointer rounded-lg border border-border bg-transparent p-1"
                />
              </label>
              <span
                aria-hidden
                className="h-10 w-10 shrink-0 rounded-lg border border-border"
                style={{
                  backgroundColor: previewColor ?? DEFAULT_BANNER_COLOR,
                }}
                suppressHydrationWarning
              />
            </div>
          </div>

          <div className="block">
            <span className="text-sm font-medium text-zinc-300">Banner image</span>
            <p className="mt-1 text-xs text-zinc-500">
              Upload a JPG, PNG, WebP, or GIF up to{" "}
              {formatMaxUploadSize(MAX_BANNER_BYTES)}. For best quality use{" "}
              {RECOMMENDED_BANNER_SIZE}. Removing resets to your Discord banner.
            </p>

            {bannerPreview ? (
              <div className="mt-3 overflow-hidden rounded-xl border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={bannerPreview}
                  alt="Banner preview"
                  className="h-28 w-full object-cover"
                />
                {coverImage ? (
                  <span className="block px-3 py-2 text-xs text-zinc-500">
                    Custom banner active
                  </span>
                ) : profile.bannerImage ? (
                  <span className="block px-3 py-2 text-xs text-zinc-500">
                    Discord banner
                  </span>
                ) : null}
              </div>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                ref={bannerInputRef}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES}
                onChange={handleBannerFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingBanner}
                onClick={() => bannerInputRef.current?.click()}
                className="rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm font-medium text-white transition hover:bg-white/[0.08] disabled:opacity-60"
              >
                {uploadingBanner
                  ? "Uploading..."
                  : bannerPreview
                    ? "Replace banner"
                    : "Upload banner"}
              </button>
              {coverImage || profile.coverImage ? (
                <button
                  type="button"
                  disabled={uploadingBanner}
                  onClick={handleRemoveBanner}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 transition hover:text-red-300 disabled:opacity-60"
                >
                  Use Discord banner
                </button>
              ) : null}
            </div>
          </div>

          <div className="block">
            <span className="text-sm font-medium text-zinc-300">Profile photo</span>
            <p className="mt-1 text-xs text-zinc-500">
              Upload a JPG, PNG, WebP, or GIF up to{" "}
              {formatMaxUploadSize(MAX_AVATAR_BYTES)}. Removing resets to your
              Discord avatar.
            </p>

            {avatarPreview ? (
              <div className="mt-3 flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarPreview}
                  alt="Avatar preview"
                  className="h-20 w-20 rounded-full border border-border object-cover"
                />
                {customImage ? (
                  <span className="text-xs text-zinc-500">Custom photo active</span>
                ) : (
                  <span className="text-xs text-zinc-500">Discord photo</span>
                )}
              </div>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                ref={avatarInputRef}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES}
                onChange={handleAvatarFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                className="rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm font-medium text-white transition hover:bg-white/[0.08] disabled:opacity-60"
              >
                {uploadingAvatar
                  ? "Uploading..."
                  : customImage
                    ? "Replace photo"
                    : "Upload photo"}
              </button>
              {profile.customImage || customImage ? (
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={handleRemoveAvatar}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 transition hover:text-red-300 disabled:opacity-60"
                >
                  Use Discord photo
                </button>
              ) : null}
            </div>
          </div>

          <div className="block">
            <span className="text-sm font-medium text-zinc-300">Live preview</span>
            <p className="mt-1 text-xs text-zinc-500">
              Click a frame or theme below to preview it here before saving.
            </p>
            <div className="mt-3">
              <ProfileCosmeticPreview
                profile={profile}
                frameId={profileFrameId}
                themeId={profileThemeId}
                avatarSrc={avatarSrc}
                bannerPreviewUrl={activeBannerPreview}
                coverColor={coverColor}
              />
            </div>
          </div>

          <ProfileCosmeticPicker
            label="Avatar frame"
            description="Unlock more frames through roles, rosters, and accolades."
            items={getAllFrames().map((frame) => ({
              ...frame,
              locked: !profile.unlockedFrames.some((item) => item.id === frame.id),
              unlockHint: frameUnlockHint(frame.id),
            }))}
            selectedId={profileFrameId}
            onSelect={setProfileFrameId}
            renderPreview={(id) => renderFrameSwatch(id as ProfileFrameId)}
          />

          <ProfileCosmeticPicker
            label="Profile theme"
            description="Banner and card effects. Locked looks show how to unlock them."
            items={getAllThemes().map((theme) => ({
              ...theme,
              locked: !profile.unlockedThemes.some((item) => item.id === theme.id),
              unlockHint: themeUnlockHint(theme.id),
            }))}
            selectedId={profileThemeId}
            onSelect={setProfileThemeId}
            renderPreview={(id) => renderThemeSwatch(id as ProfileThemeId)}
          />

          <fieldset className="block space-y-3 rounded-xl border border-border bg-white/[0.02] p-4">
            <legend className="px-1 text-sm font-medium text-zinc-300">
              Privacy
            </legend>
            <p className="text-xs text-zinc-500">
              Choose what other members can see on your profile. You always see
              everything on your own page.
            </p>
            {(
              [
                ["showBio", "Bio"],
                ["showFollowers", "Followers list"],
                ["showFollowing", "Following list"],
                ["showActivity", "Activity feed"],
                ["showOnlineStatus", "Online status"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-1 py-1"
              >
                <span className="text-sm text-zinc-300">{label}</span>
                <input
                  type="checkbox"
                  checked={privacy[key]}
                  onChange={(event) =>
                    setPrivacy((current) => ({
                      ...current,
                      [key]: event.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-border bg-white/[0.04] text-violet-500 focus:ring-violet-500/40"
                />
              </label>
            ))}
          </fieldset>

          {error ? (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm whitespace-pre-wrap text-red-300">
              {error}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-400 transition hover:text-zinc-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingBanner || uploadingAvatar}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2 text-sm font-semibold text-white transition hover:from-violet-500 hover:to-fuchsia-500 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
