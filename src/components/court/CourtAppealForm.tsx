"use client";

import { useState } from "react";

type CourtAppealFormProps = {
  caseId: number;
  onSuccess: () => void;
};

export function CourtAppealForm({ caseId, onSuccess }: CourtAppealFormProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/court/appeals", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId, reason }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to file appeal.");
      }
      onSuccess();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Failed to file appeal.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3">
      <label htmlFor={`appeal-${caseId}`} className="block text-sm text-zinc-400">
        Why should this record be expunged?
      </label>
      <textarea
        id={`appeal-${caseId}`}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        rows={4}
        minLength={20}
        required
        className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
        placeholder="Explain your appeal (minimum 20 characters)..."
      />
      {error ? (
        <p className="text-sm text-red-300">{error}</p>
      ) : null}
      <button
        type="submit"
        disabled={busy || reason.trim().length < 20}
        className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500 disabled:opacity-50"
      >
        {busy ? "Submitting..." : "Submit appeal"}
      </button>
    </form>
  );
}
