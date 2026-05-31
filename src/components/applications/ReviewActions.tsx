"use client";

import { useState } from "react";

import type { ApplicationReviewAction } from "@/lib/application-types";

type ReviewActionsProps = {
  submissionId: number;
  // Which review actions are available given the submission's current stage.
  availableActions: ApplicationReviewAction[];
  onReviewed: () => void;
  onNoteAdded: () => void;
};

const ACTION_LABELS: Record<ApplicationReviewAction, string> = {
  requirements_met: "Mark requirements met",
  requirements_not_met: "Mark requirements not met",
  accepted: "Accept",
  denied: "Deny",
};

const ACTION_STYLES: Record<ApplicationReviewAction, string> = {
  requirements_met:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20",
  requirements_not_met:
    "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20",
  accepted:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20",
  denied: "border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20",
};

export function ReviewActions({
  submissionId,
  availableActions,
  onReviewed,
  onNoteAdded,
}: ReviewActionsProps) {
  const [actionNotes, setActionNotes] = useState("");
  const [pendingAction, setPendingAction] =
    useState<ApplicationReviewAction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [note, setNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  async function handleReview(action: ApplicationReviewAction) {
    setPendingAction(action);
    setActionError(null);
    try {
      const response = await fetch(
        `/api/applications/submissions/${submissionId}/review`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            notes: actionNotes.trim() || undefined,
          }),
        },
      );
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to record this decision.");
      }
      setActionNotes("");
      onReviewed();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Failed to record this decision.",
      );
    } finally {
      setPendingAction(null);
    }
  }

  async function handleAddNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = note.trim();
    if (!content) {
      setNoteError("Write a note before saving.");
      return;
    }
    setSavingNote(true);
    setNoteError(null);
    try {
      const response = await fetch(
        `/api/applications/submissions/${submissionId}/notes`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
        },
      );
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to add the note.");
      }
      setNote("");
      onNoteAdded();
    } catch (error) {
      setNoteError(
        error instanceof Error ? error.message : "Failed to add the note.",
      );
    } finally {
      setSavingNote(false);
    }
  }

  const busy = pendingAction !== null;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-white">Decision</h2>

        {availableActions.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-400">
            There are no actions available at this stage.
          </p>
        ) : (
          <>
            <div>
              <label
                htmlFor="review-action-notes"
                className="mt-4 block text-xs font-medium text-zinc-400"
              >
                Decision notes (optional)
              </label>
              <textarea
                id="review-action-notes"
                rows={2}
                value={actionNotes}
                onChange={(event) => setActionNotes(event.target.value)}
                disabled={busy}
                placeholder="Add context recorded with this decision."
                className="mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
              />
            </div>

            {actionError ? (
              <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                {actionError}
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-3">
              {availableActions.map((action) => (
                <button
                  key={action}
                  type="button"
                  disabled={busy}
                  onClick={() => handleReview(action)}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${ACTION_STYLES[action]}`}
                >
                  {pendingAction === action
                    ? "Working..."
                    : ACTION_LABELS[action]}
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-white">Add a note</h2>
        <form onSubmit={handleAddNote} className="mt-3">
          <label htmlFor="review-note" className="sr-only">
            Note
          </label>
          <textarea
            id="review-note"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            disabled={savingNote}
            placeholder="Leave an internal note for other reviewers."
            className="w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
          />
          {noteError ? (
            <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {noteError}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={savingNote}
            className="mt-3 rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {savingNote ? "Saving..." : "Add note"}
          </button>
        </form>
      </section>
    </div>
  );
}
