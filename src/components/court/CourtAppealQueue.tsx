"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { CourtStatusBadge } from "@/components/court/CourtStatusBadge";
import type { CourtAppeal } from "@/lib/court-types";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function CourtAppealQueue() {
  const [appeals, setAppeals] = useState<CourtAppeal[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/court/appeals", {
          credentials: "include",
        });
        const data = (await response.json()) as {
          appeals?: CourtAppeal[];
          error?: string;
        };
        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load appeals.");
        }
        if (!cancelled) setAppeals(data.appeals ?? []);
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load appeals.",
          );
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <p className="mt-10 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
        {error}
      </p>
    );
  }

  if (appeals === null) {
    return (
      <p className="mt-10 rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
        Loading appeal queue...
      </p>
    );
  }

  if (appeals.length === 0) {
    return (
      <p className="mt-10 rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
        No pending appeals.
      </p>
    );
  }

  return (
    <div className="mt-8 overflow-hidden rounded-2xl border border-border">
      <table className="min-w-full divide-y divide-border text-sm">
        <thead className="bg-surface">
          <tr>
            <th className="px-4 py-3 text-left font-medium text-zinc-400">Case</th>
            <th className="px-4 py-3 text-left font-medium text-zinc-400">Filed by</th>
            <th className="px-4 py-3 text-left font-medium text-zinc-400">Filed</th>
            <th className="px-4 py-3 text-left font-medium text-zinc-400">Status</th>
            <th className="px-4 py-3 text-right font-medium text-zinc-400">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-background/40">
          {appeals.map((appeal) => (
            <tr key={appeal.id}>
              <td className="px-4 py-3 text-white">
                {appeal.case?.caseNumber ?? `#${appeal.caseId}`}
                {appeal.case ? (
                  <span className="block text-xs text-zinc-500">
                    {appeal.case.characterName}
                  </span>
                ) : null}
              </td>
              <td className="px-4 py-3 text-zinc-300">{appeal.filerName}</td>
              <td className="px-4 py-3 text-zinc-400">{formatDate(appeal.filedAt)}</td>
              <td className="px-4 py-3">
                <CourtStatusBadge status={appeal.status} />
              </td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={`/court/review/${appeal.id}`}
                  className="text-violet-300 hover:text-violet-200"
                >
                  Review
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
