"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { ContentCard } from "@/components/layout/ContentCard";
import {
  filterAccoladeBadges,
  ProfileAccoladeCards,
} from "@/components/profile/ProfileAccoladeCards";
import { cn } from "@/lib/cn";
import {
  canRemoveManualAccoladeLabel,
  listGrantableManualAccolades,
  type ManualAccoladeOption,
} from "@/lib/manual-accolades";
import type { ProfileBadge } from "@/lib/profile-types";
import type { StaffRole } from "@/lib/roles";

type ProfileAccoladesSectionProps = {
  discordId: string;
  badges: ProfileBadge[];
  canManage: boolean;
  grantorDiscordId: string | null;
  grantorRole: StaffRole | null;
  grantorIsWebmaster: boolean;
};

export function ProfileAccoladesSection({
  discordId,
  badges: initialBadges,
  canManage,
  grantorDiscordId,
  grantorRole,
  grantorIsWebmaster,
}: ProfileAccoladesSectionProps) {
  const router = useRouter();
  const [badges, setBadges] = useState(initialBadges);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const manualBadges = badges.filter(
    (badge) =>
      badge.id != null &&
      (badge.kind === "manual" || badge.kind === "classified"),
  );
  const displayBadges = filterAccoladeBadges(badges);
  const existingManualLabels = new Set(
    manualBadges.map((badge) => badge.label.toLowerCase()),
  );

  const grantableOptions = useMemo(() => {
    if (!grantorDiscordId) return [];
    return listGrantableManualAccolades(
      grantorDiscordId,
      grantorRole,
      grantorIsWebmaster,
    );
  }, [grantorDiscordId, grantorRole, grantorIsWebmaster]);

  const removableManualBadges = manualBadges.filter(
    (badge) =>
      grantorDiscordId &&
      canRemoveManualAccoladeLabel(
        badge.label,
        grantorDiscordId,
        grantorRole,
        grantorIsWebmaster,
      ),
  );

  if (displayBadges.length === 0 && !canManage) {
    return null;
  }

  async function handleAdd(label: string) {
    setError(null);
    setSuccess(null);

    const response = await fetch(`/api/profile/${discordId}/accolades`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      error?: string;
      accolade?: ProfileBadge;
    };

    if (response.status === 409) {
      throw new Error("That accolade is already on this profile.");
    }

    if (!response.ok) {
      throw new Error(data.error ?? "Failed to add accolade.");
    }

    if (data.accolade) {
      setBadges((current) => [...current, data.accolade!]);
    }
    setSuccess(`${label} added.`);
    router.refresh();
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
    <>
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

        {canManage &&
        grantorDiscordId &&
        (grantableOptions.length > 0 || removableManualBadges.length > 0) ? (
          <div className="mt-4 space-y-4 border-t border-white/[0.06] pt-4">
            {grantableOptions.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setSuccess(null);
                  setPickerOpen(true);
                }}
                className="rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
              >
                Add accolade
              </button>
            ) : null}

            {removableManualBadges.length > 0 ? (
              <div>
                <p className="text-xs font-medium text-zinc-400">
                  Remove manual accolades
                </p>
                <ul className="mt-2 space-y-2">
                  {removableManualBadges.map((badge) => (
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

      {pickerOpen && grantorDiscordId ? (
        <AddAccoladeDialog
          options={grantableOptions}
          existingLabels={existingManualLabels}
          onClose={() => setPickerOpen(false)}
          onAdd={handleAdd}
          onError={setError}
        />
      ) : null}
    </>
  );
}

type AddAccoladeDialogProps = {
  options: ManualAccoladeOption[];
  existingLabels: Set<string>;
  onClose: () => void;
  onAdd: (label: string) => Promise<void>;
  onError: (message: string | null) => void;
};

function AccoladePickerButton({
  option,
  alreadyAdded,
  isAdding,
  disabled,
  onSelect,
}: {
  option: ManualAccoladeOption;
  alreadyAdded: boolean;
  isAdding: boolean;
  disabled: boolean;
  onSelect: (label: string) => void;
}) {
  const isFounderTier = option.tier === "founder";
  const isClassifiedTier = option.tier === "classified";

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(option.label)}
      className={cn(
        "rounded-xl border px-4 py-3 text-left transition",
        alreadyAdded
          ? "cursor-not-allowed border-white/10 bg-white/[0.02] opacity-50"
          : isAdding
            ? isClassifiedTier
              ? "border-zinc-600/50 bg-black/40"
              : isFounderTier
                ? "border-amber-500/50 bg-amber-500/10"
                : "border-cyan-500/50 bg-cyan-500/10"
            : isClassifiedTier
              ? "border-zinc-700/50 bg-black/50 hover:border-zinc-500/50 hover:bg-black/70"
              : isFounderTier
                ? "border-amber-500/30 bg-amber-500/[0.08] hover:border-amber-400/50 hover:bg-amber-500/[0.12]"
                : "border-border bg-white/[0.03] hover:border-cyan-500/40 hover:bg-cyan-500/[0.07]",
        disabled && !alreadyAdded && !isAdding
          ? "cursor-not-allowed opacity-60"
          : null,
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-sm",
            isFounderTier
              ? "border-amber-400/40 bg-amber-500/20 text-amber-200"
              : isClassifiedTier
                ? "border-zinc-700 bg-black font-mono text-[10px] text-zinc-500"
                : "border-cyan-400/30 bg-cyan-500/15 text-cyan-200",
          )}
        >
          {isFounderTier ? "♛" : isClassifiedTier ? "██" : "✦"}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">{option.label}</p>
          <p className="mt-0.5 text-xs text-zinc-500">
            {alreadyAdded
              ? "Already on profile"
              : isAdding
                ? "Adding..."
                : option.description}
          </p>
        </div>
      </div>
    </button>
  );
}

function AddAccoladeDialog({
  options,
  existingLabels,
  onClose,
  onAdd,
  onError,
}: AddAccoladeDialogProps) {
  const [addingLabel, setAddingLabel] = useState<string | null>(null);

  const founderOptions = options.filter((option) => option.tier === "founder");
  const classifiedOptions = options.filter(
    (option) => option.tier === "classified",
  );
  const staffOptions = options.filter((option) => option.tier === "staff");

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !addingLabel) onClose();
    }
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [addingLabel, onClose]);

  async function handleSelect(label: string) {
    setAddingLabel(label);
    onError(null);
    try {
      await onAdd(label);
      onClose();
    } catch (addError) {
      onError(
        addError instanceof Error
          ? addError.message
          : "Failed to add accolade.",
      );
    } finally {
      setAddingLabel(null);
    }
  }

  function renderOption(option: ManualAccoladeOption) {
    const alreadyAdded = existingLabels.has(option.label.toLowerCase());
    const isAdding = addingLabel === option.label;
    const disabled = alreadyAdded || Boolean(addingLabel);

    return (
      <AccoladePickerButton
        key={option.id}
        option={option}
        alreadyAdded={alreadyAdded}
        isAdding={isAdding}
        disabled={disabled}
        onSelect={(label) => void handleSelect(label)}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add accolade"
    >
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        disabled={Boolean(addingLabel)}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm disabled:cursor-not-allowed"
      />
      <div className="relative z-10 max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-background p-6 shadow-2xl shadow-black/60 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Add accolade</h2>
            <p className="mt-1 text-sm text-zinc-400">
              Choose an accolade to grant on this profile.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(addingLabel)}
            aria-label="Close"
            className="rounded-lg px-2 py-1 text-zinc-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        {founderOptions.length > 0 ? (
          <div className="mt-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400/90">
              Founder team
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {founderOptions.map(renderOption)}
            </div>
          </div>
        ) : null}

        {classifiedOptions.length > 0 ? (
          <div className="mt-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Compartmented
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {classifiedOptions.map(renderOption)}
            </div>
          </div>
        ) : null}

        {staffOptions.length > 0 ? (
          <div className={cn(founderOptions.length > 0 ? "mt-6" : "mt-6")}>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-400/90">
              Community recognition
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {staffOptions.map(renderOption)}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
