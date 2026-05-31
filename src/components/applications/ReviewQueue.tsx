"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { ApplicationStatusBadge } from "@/components/applications/ApplicationStatusBadge";
import type { ApplicationSubmission } from "@/lib/application-types";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function ReviewQueue() {
  const [submissions, setSubmissions] = useState<ApplicationSubmission[] | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/applications/submissions", {
          credentials: "include",
        });
        const data = (await response.json().catch(() => ({}))) as {
          submissions?: ApplicationSubmission[];
          error?: string;
        };
        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load the review queue.");
        }
        if (!cancelled) {
          setSubmissions(
            Array.isArray(data)
              ? (data as ApplicationSubmission[])
              : (data.submissions ?? []),
          );
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load the review queue.",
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

  if (submissions === null) {
    return (
      <p className="mt-10 rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
        Loading the review queue...
      </p>
    );
  }

  if (submissions.length === 0) {
    return (
      <p className="mt-10 rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
        There are no submissions to review right now.
      </p>
    );
  }

  return (
    <div className="mt-10 overflow-hidden rounded-2xl border border-border bg-surface">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs uppercase tracking-wider text-zinc-500">
            <th className="px-4 py-3 font-medium">Application</th>
            <th className="px-4 py-3 font-medium">Stage</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Submitted</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {submissions.map((submission) => (
            <tr
              key={submission.id}
              className="border-b border-border last:border-b-0"
            >
              <td className="px-4 py-3 font-medium text-white">
                {submission.applicationType}
              </td>
              <td className="px-4 py-3 text-zinc-400">
                Stage {submission.currentStage}
              </td>
              <td className="px-4 py-3">
                <ApplicationStatusBadge status={submission.status} />
              </td>
              <td className="px-4 py-3 text-zinc-400">
                {formatDate(submission.createdAt)}
              </td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={`/reviewboard/${submission.id}`}
                  className="rounded-lg border border-border bg-white/[0.04] px-3 py-1.5 text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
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
