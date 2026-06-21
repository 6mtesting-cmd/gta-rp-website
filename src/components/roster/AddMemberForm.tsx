"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type AddMemberFormProps = {
  rosterId: number;
  isPolice: boolean;
};

type MemberPreview = {
  discordId: string;
  displayName: string;
  image: string | null;
  rank: string | null;
};

type PendingMember = MemberPreview & {
  callsign: string;
  badgeNumber: string;
  notes: string;
};

export function AddMemberForm({ rosterId, isPolice }: AddMemberFormProps) {
  const router = useRouter();
  const [discordId, setDiscordId] = useState("");
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingMember | null>(null);

  async function handleLookup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = discordId.trim();
    if (!trimmed) {
      setError("Enter a Discord ID.");
      return;
    }

    setLoadingPreview(true);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(
        `/api/rosters/${rosterId}/members/preview?discordId=${encodeURIComponent(trimmed)}`,
        { credentials: "include" },
      );

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        discordId?: string;
        displayName?: string;
        image?: string | null;
        rank?: string | null;
      };

      if (response.status === 409) {
        setError("That member is already on this roster.");
        return;
      }

      if (!response.ok) {
        throw new Error(data.error ?? "Could not look up that Discord ID.");
      }

      setPending({
        discordId: data.discordId ?? trimmed,
        displayName: data.displayName ?? trimmed,
        image: data.image ?? null,
        rank: data.rank ?? null,
        callsign: "",
        badgeNumber: "",
        notes: "",
      });
    } catch (lookupError) {
      setError(
        lookupError instanceof Error
          ? lookupError.message
          : "Could not look up that Discord ID.",
      );
    } finally {
      setLoadingPreview(false);
    }
  }

  function closeDialog() {
    if (submitting) return;
    setPending(null);
  }

  async function handleConfirmAdd() {
    if (!pending) return;

    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/rosters/${rosterId}/members`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          discordId: pending.discordId,
          ...(isPolice
            ? {
                callsign: pending.callsign,
                badgeNumber: pending.badgeNumber,
              }
            : {}),
          notes: pending.notes,
        }),
      });

      if (response.status === 409) {
        setError("That member is already on this roster.");
        setPending(null);
        return;
      }

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        rank?: string | null;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to add member.");
      }

      const rank = data.rank ?? pending.rank;
      setSuccess(
        rank
          ? `Member added with rank ${rank}.`
          : "Member added.",
      );
      setDiscordId("");
      setPending(null);
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Failed to add member.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <form
        onSubmit={handleLookup}
        className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
      >
        <label
          htmlFor={`add-member-${rosterId}`}
          className="block text-sm font-medium text-zinc-300"
        >
          Add member by Discord ID
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            id={`add-member-${rosterId}`}
            name="discordId"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="123456789012345678"
            value={discordId}
            onChange={(event) => setDiscordId(event.target.value)}
            disabled={loadingPreview || submitting}
            className="w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50 sm:max-w-xs"
          />
          <button
            type="submit"
            disabled={loadingPreview || submitting}
            className="rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {loadingPreview ? "Looking up..." : "Add member"}
          </button>
        </div>

        {error ? (
          <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        ) : null}
        {success ? (
          <p className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
            {success}
          </p>
        ) : null}
      </form>

      {pending ? (
        <AddMemberDialog
          member={pending}
          isPolice={isPolice}
          submitting={submitting}
          onChange={setPending}
          onClose={closeDialog}
          onConfirm={handleConfirmAdd}
        />
      ) : null}
    </>
  );
}

type AddMemberDialogProps = {
  member: PendingMember;
  isPolice: boolean;
  submitting: boolean;
  onChange: (member: PendingMember) => void;
  onClose: () => void;
  onConfirm: () => void;
};

function AddMemberDialog({
  member,
  isPolice,
  submitting,
  onChange,
  onClose,
  onConfirm,
}: AddMemberDialogProps) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting) onClose();
    }
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, submitting]);

  function updateField<K extends "callsign" | "badgeNumber" | "notes">(
    key: K,
    value: PendingMember[K],
  ) {
    onChange({ ...member, [key]: value });
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add roster member"
    >
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        disabled={submitting}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm disabled:cursor-not-allowed"
      />
      <div className="relative z-10 max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-background p-6 shadow-2xl shadow-black/60 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Add to roster</h2>
            <p className="mt-1 text-sm text-zinc-400">
              Confirm details before adding this member.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
            className="rounded-lg px-2 py-1 text-zinc-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <span className="text-xs font-medium text-zinc-400">Member</span>
            <p className="mt-1 rounded-lg border border-border bg-white/[0.03] px-3 py-2 text-sm text-white">
              {member.displayName}
            </p>
            <p className="mt-1 text-xs text-zinc-500">ID: {member.discordId}</p>
          </div>

          <div>
            <span className="text-xs font-medium text-zinc-400">Rank</span>
            <p className="mt-1 rounded-lg border border-border bg-white/[0.03] px-3 py-2 text-sm text-zinc-300">
              {member.rank ?? "No matching role detected"}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Pulled from their Discord role for this roster.
            </p>
          </div>

          {isPolice ? (
            <>
              <label className="block">
                <span className="text-xs font-medium text-zinc-400">
                  Callsign
                </span>
                <input
                  type="text"
                  value={member.callsign}
                  maxLength={60}
                  onChange={(event) =>
                    updateField("callsign", event.target.value)
                  }
                  disabled={submitting}
                  placeholder="Optional"
                  className="mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-zinc-400">
                  Badge number
                </span>
                <input
                  type="text"
                  value={member.badgeNumber}
                  maxLength={60}
                  onChange={(event) =>
                    updateField("badgeNumber", event.target.value)
                  }
                  disabled={submitting}
                  placeholder="Optional"
                  className="mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
                />
              </label>
            </>
          ) : null}

          <label className="block">
            <span className="text-xs font-medium text-zinc-400">
              Notes (staff only)
            </span>
            <textarea
              rows={3}
              value={member.notes}
              maxLength={1000}
              onChange={(event) => updateField("notes", event.target.value)}
              disabled={submitting}
              placeholder="Optional internal notes"
              className="mt-1 w-full resize-y rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
            />
          </label>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-border bg-white/[0.04] px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/[0.08] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? "Adding..." : "Add to roster"}
          </button>
        </div>
      </div>
    </div>
  );
}
