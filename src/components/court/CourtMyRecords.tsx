"use client";

import { useEffect, useState } from "react";

import { CourtAppealForm } from "@/components/court/CourtAppealForm";
import { CourtStatusBadge } from "@/components/court/CourtStatusBadge";
import {
  daysUntilAppealEligible,
  isAppealEligible,
  type CourtRecordSearchResult,
} from "@/lib/court-types";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function CourtMyRecords() {
  const [records, setRecords] = useState<CourtRecordSearchResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [appealCaseId, setAppealCaseId] = useState<number | null>(null);

  async function load() {
    setError(null);
    try {
      const response = await fetch("/api/court/my-records", {
        credentials: "include",
      });
      const data = (await response.json()) as {
        records?: CourtRecordSearchResult[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to load records.");
      }
      setRecords(data.records ?? []);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Failed to load records.",
      );
    }
  }

  useEffect(() => {
    void load();
  }, []);

  if (error) {
    return (
      <p className="mt-10 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
        {error}
      </p>
    );
  }

  if (records === null) {
    return (
      <p className="mt-10 rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
        Loading your records...
      </p>
    );
  }

  if (records.length === 0) {
    return (
      <p className="mt-10 rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
        No arrest records are linked to your Discord account.
      </p>
    );
  }

  return (
    <div className="mt-8 space-y-4">
      {records.map((record) => {
        const eligible = isAppealEligible(record.arrestedAt);
        const daysLeft = daysUntilAppealEligible(record.arrestedAt);
        const canAppeal =
          eligible &&
          record.status !== "expunged" &&
          record.status !== "appeal_granted" &&
          record.status !== "appeal_pending";

        return (
          <article
            key={record.id}
            className="rounded-2xl border border-border bg-surface p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {record.caseNumber}
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Arrested {formatDate(record.arrestedAt)}
                  {record.location ? ` · ${record.location}` : ""}
                </p>
              </div>
              <CourtStatusBadge status={record.status} />
            </div>

            {record.charges.length > 0 ? (
              <ul className="mt-4 space-y-1 text-sm text-zinc-300">
                {record.charges.map((charge) => (
                  <li key={charge.id}>
                    {charge.chargeName}
                    {charge.status === "expunged" ? (
                      <span className="text-emerald-400"> (expunged)</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}

            {canAppeal ? (
              <button
                type="button"
                onClick={() =>
                  setAppealCaseId(appealCaseId === record.id ? null : record.id)
                }
                className="mt-4 rounded-lg border border-violet-500/30 bg-violet-500/10 px-4 py-2 text-sm font-medium text-violet-200 transition hover:bg-violet-500/20"
              >
                {appealCaseId === record.id ? "Cancel appeal" : "File appeal"}
              </button>
            ) : null}

            {!eligible && record.status === "active" ? (
              <p className="mt-3 text-sm text-zinc-500">
                Appeals available in {daysLeft} day{daysLeft === 1 ? "" : "s"}.
              </p>
            ) : null}

            {appealCaseId === record.id ? (
              <CourtAppealForm
                caseId={record.id}
                onSuccess={() => {
                  setAppealCaseId(null);
                  void load();
                }}
              />
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
