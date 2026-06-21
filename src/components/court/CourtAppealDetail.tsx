"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { CourtStatusBadge } from "@/components/court/CourtStatusBadge";
import type { CourtAppeal } from "@/lib/court-types";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

type CourtAppealDetailProps = {
  appeal: CourtAppeal;
};

export function CourtAppealDetail({ appeal }: CourtAppealDetailProps) {
  const router = useRouter();
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function decide(decision: "granted" | "denied") {
    setBusy(true);
    setError(null);

    try {
      const response = await fetch(`/api/court/appeals/${appeal.id}/decide`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, notes }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to submit decision.");
      }
      router.push("/court/review");
      router.refresh();
    } catch (decideError) {
      setError(
        decideError instanceof Error
          ? decideError.message
          : "Failed to submit decision.",
      );
    } finally {
      setBusy(false);
    }
  }

  const courtCase = appeal.case;

  return (
    <div className="mt-8 space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Appeal #{appeal.id}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Filed by {appeal.filerName} on {formatDate(appeal.filedAt)}
            </p>
          </div>
          <CourtStatusBadge status={appeal.status} />
        </div>

        <div className="mt-6 space-y-4 text-sm">
          <div>
            <p className="font-medium text-zinc-400">Appeal reason</p>
            <p className="mt-1 whitespace-pre-wrap text-zinc-200">{appeal.reason}</p>
          </div>

          {courtCase ? (
            <>
              <div>
                <p className="font-medium text-zinc-400">Case</p>
                <p className="mt-1 text-zinc-200">
                  {courtCase.caseNumber} — {courtCase.characterName}
                </p>
                <p className="text-zinc-500">
                  Arrested {formatDate(courtCase.arrestedAt)}
                </p>
              </div>

              {courtCase.charges && courtCase.charges.length > 0 ? (
                <div>
                  <p className="font-medium text-zinc-400">Charges</p>
                  <ul className="mt-1 space-y-1 text-zinc-300">
                    {courtCase.charges.map((charge) => (
                      <li key={charge.id}>
                        {charge.chargeName}
                        {charge.chargeCode ? ` (${charge.chargeCode})` : ""}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {courtCase.narrative ? (
                <div>
                  <p className="font-medium text-zinc-400">Narrative</p>
                  <p className="mt-1 whitespace-pre-wrap text-zinc-300">
                    {courtCase.narrative}
                  </p>
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      {appeal.status === "pending" ? (
        <div className="rounded-2xl border border-border bg-surface p-6">
          <label htmlFor="reviewer-notes" className="block text-sm text-zinc-400">
            Reviewer notes (optional)
          </label>
          <textarea
            id="reviewer-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-white focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
          />

          {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => void decide("granted")}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              Grant expungement
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void decide("denied")}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
            >
              Deny appeal
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
