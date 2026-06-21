"use client";

import { useState } from "react";

import { CourtStatusBadge } from "@/components/court/CourtStatusBadge";
import type { CourtRecordSearchResult } from "@/lib/court-types";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function CourtRecordSearch() {
  const [query, setQuery] = useState("");
  const [records, setRecords] = useState<CourtRecordSearchResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSearch(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/court/records?q=${encodeURIComponent(query.trim())}`,
      );
      const data = (await response.json()) as {
        records?: CourtRecordSearchResult[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Search failed.");
      }
      setRecords(data.records ?? []);
    } catch (searchError) {
      setError(
        searchError instanceof Error ? searchError.message : "Search failed.",
      );
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-8 space-y-6">
      <form onSubmit={(e) => void handleSearch(e)} className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by character name..."
          className="flex-1 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3 text-sm font-semibold text-white transition hover:from-violet-500 hover:to-fuchsia-500 disabled:opacity-50"
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      ) : null}

      {records === null ? (
        <p className="text-sm text-zinc-500">
          Enter a character name to search public arrest records. Sealed and
          expunged cases are not shown.
        </p>
      ) : records.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
          No public records found for that search.
        </p>
      ) : (
        <div className="space-y-4">
          {records.map((record) => (
            <article
              key={record.id}
              className="rounded-2xl border border-border bg-surface p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    {record.characterName}
                  </h2>
                  <p className="mt-1 text-sm text-zinc-500">
                    {record.caseNumber} · Arrested {formatDate(record.arrestedAt)}
                  </p>
                </div>
                <CourtStatusBadge status={record.status} />
              </div>

              {record.arrestingOfficer ? (
                <p className="mt-3 text-sm text-zinc-400">
                  Officer: {record.arrestingOfficer}
                  {record.agency ? ` · ${record.agency}` : ""}
                </p>
              ) : null}

              {record.charges.length > 0 ? (
                <ul className="mt-4 space-y-1 text-sm text-zinc-300">
                  {record.charges.map((charge) => (
                    <li key={charge.id}>
                      {charge.chargeName}
                      {charge.chargeCode ? ` (${charge.chargeCode})` : ""}
                      <span className="text-zinc-500"> — {charge.severity}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
