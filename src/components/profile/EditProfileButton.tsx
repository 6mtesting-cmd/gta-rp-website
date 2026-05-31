"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import type { EditableProfile, ProfileData } from "@/lib/profile-types";

type EditProfileButtonProps = {
  profile: ProfileData;
};

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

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

  const [bio, setBio] = useState(profile.bio ?? "");
  const [coverColor, setCoverColor] = useState(profile.coverColor ?? "");
  const [coverImage, setCoverImage] = useState(profile.coverImage ?? "");
  const [customImage, setCustomImage] = useState(profile.customImage ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Close on Escape and lock background scroll while open.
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

  function buildChangedFields(): EditableProfile | { error: string } {
    const next: EditableProfile = {};

    const trimmedBio = bio.trim();
    if ((profile.bio ?? "") !== trimmedBio) {
      next.bio = trimmedBio === "" ? null : trimmedBio;
    }

    const trimmedColor = coverColor.trim();
    if ((profile.coverColor ?? "") !== trimmedColor) {
      if (trimmedColor !== "" && !HEX_RE.test(trimmedColor)) {
        return { error: "Banner color must be a hex value like #7c3aed." };
      }
      next.coverColor = trimmedColor === "" ? null : trimmedColor;
    }

    const trimmedCover = coverImage.trim();
    if ((profile.coverImage ?? "") !== trimmedCover) {
      if (trimmedCover !== "" && !isHttpsUrl(trimmedCover)) {
        return { error: "Banner image URL must start with https://." };
      }
      next.coverImage = trimmedCover === "" ? null : trimmedCover;
    }

    const trimmedAvatar = customImage.trim();
    if ((profile.customImage ?? "") !== trimmedAvatar) {
      if (trimmedAvatar !== "" && !isHttpsUrl(trimmedAvatar)) {
        return { error: "Avatar URL must start with https://." };
      }
      next.customImage = trimmedAvatar === "" ? null : trimmedAvatar;
    }

    return next;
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

  const previewColor = HEX_RE.test(coverColor.trim())
    ? coverColor.trim()
    : null;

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
        className="relative z-10 max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-background p-6 shadow-2xl shadow-black/60 sm:p-8"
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

          <label className="block">
            <span className="text-sm font-medium text-zinc-300">
              Banner color
            </span>
            <div className="mt-1 flex items-center gap-3">
              <input
                type="text"
                value={coverColor}
                onChange={(event) => setCoverColor(event.target.value)}
                placeholder="#7c3aed"
                className="w-full rounded-lg border border-border bg-white/[0.03] px-3 py-2 text-sm text-white outline-none transition focus:border-violet-500/50"
              />
              <span
                aria-hidden
                className="h-9 w-9 shrink-0 rounded-lg border border-border"
                style={previewColor ? { backgroundColor: previewColor } : undefined}
                suppressHydrationWarning
              />
            </div>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-zinc-300">
              Banner image URL
            </span>
            <input
              type="url"
              value={coverImage}
              onChange={(event) => setCoverImage(event.target.value)}
              placeholder="https://..."
              className="mt-1 w-full rounded-lg border border-border bg-white/[0.03] px-3 py-2 text-sm text-white outline-none transition focus:border-violet-500/50"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-zinc-300">
              Custom avatar URL
            </span>
            <input
              type="url"
              value={customImage}
              onChange={(event) => setCustomImage(event.target.value)}
              placeholder="https://..."
              className="mt-1 w-full rounded-lg border border-border bg-white/[0.03] px-3 py-2 text-sm text-white outline-none transition focus:border-violet-500/50"
            />
            <span className="mt-1 block text-xs text-zinc-500">
              Whitelisted hosts only (e.g. Discord, Imgur).
            </span>
          </label>

          {error ? (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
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
              disabled={saving}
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
