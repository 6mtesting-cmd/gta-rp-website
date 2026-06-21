"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { ContentCard } from "@/components/layout/ContentCard";
import {
  filterAccoladeBadges,
  ProfileAccoladeCards,
} from "@/components/profile/ProfileAccoladeCards";
import { ACCOLADE_LABEL_MAX } from "@/lib/accolades-store";
import type { ProfileBadge } from "@/lib/profile-types";

type ProfileAccoladesSectionProps = {
  discordId: string;
  badges: ProfileBadge[];
  canManage: boolean;
};

export function ProfileAccoladesSection({
  discordId,
  badges: initialBadges,
  canManage,
}: ProfileAccoladesSectionProps) {
  const router = useRouter();
  const [badges, setBadges] = useState(initialBadges);
  const [label, setLabel] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const manualBadges = badges.filter((badge) => badge.kind === "manual");
  const displayBadges = filterAccoladeBadges(badges);

  if (displayBadges.length === 0 && !canManage) {
    return null;
  }

  async function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) {
      setError("Enter an accolade name.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/api/profile/${discordId}/accolades`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: trimmed }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        accolade?: ProfileBadge;
      };

      if (response.status === 409) {
        setError("That accolade is already on this profile.");
        return;
      }

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to add accolade.");
      }

      if (data.accolade) {
        setBadges((current) => [...current, data.accolade!]);
      }
      setLabel("");
      setSuccess("Accolade added.");
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Failed to add accolade.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemove(accoladeId: number) {
    setRemovingId(accoladeId);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(
        `/api/profile/${discordId}/accolades/${accoladeId}`,
        { method: "DELETE", credentials: "include" },
      );

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to remove accolade.");
      }

      setBadges((current) =>
        current.filter((badge) => badge.id !== accoladeId),
      );
      setSuccess("Accolade removed.");
      router.refresh();
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : "Failed to remove accolade.",
      );
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <ContentCard className="p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-violet-400">
          Accolades
        </h2>
        {displayBadges.length > 0 ? (
          <span className="text-xs text-zinc-600">
            {displayBadges.length}
          </span>
        ) : null}
      </div>
      <p className="mt-1 text-xs text-zinc-500">
        Achievements and staff recognition
      </p>

      {displayBadges.length > 0 ? (
        <ProfileAccoladeCards badges={badges} />
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-3 py-4 text-center text-sm text-zinc-500">
          No accolades yet.
        </p>
      )}

      {canManage ? (
        <div className="mt-4 space-y-4 border-t border-white/[0.06] pt-4">
          <form onSubmit={handleAdd} className="space-y-3">
            <label
              htmlFor={`accolade-add-${discordId}`}
              className="block text-xs font-medium text-zinc-400"
            >
              Add accolade
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id={`accolade-add-${discordId}`}
                type="text"
                value={label}
                maxLength={ACCOLADE_LABEL_MAX}
                onChange={(event) => setLabel(event.target.value)}
                disabled={submitting}
                placeholder="Outstanding Roleplay"
                className="w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50 sm:shrink-0"
              >
                {submitting ? "Adding..." : "Add"}
              </button>
            </div>
          </form>

          {manualBadges.length > 0 ? (
            <div>
              <p className="text-xs font-medium text-zinc-400">
                Remove manual accolades
              </p>
              <ul className="mt-2 space-y-2">
                {manualBadges.map((badge) => (
                  <li
                    key={badge.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-white/[0.03] px-3 py-2"
                  >
                    <span className="text-sm text-zinc-200">{badge.label}</span>
                    <button
                      type="button"
                      onClick={() => badge.id && void handleRemove(badge.id)}
                      disabled={removingId === badge.id}
                      className="rounded-md border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                    >
                      {removingId === badge.id ? "Removing..." : "Remove"}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {error ? (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}
          {success ? (
            <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
              {success}
            </p>
          ) : null}
        </div>
      ) : null}
    </ContentCard>
  );
}
