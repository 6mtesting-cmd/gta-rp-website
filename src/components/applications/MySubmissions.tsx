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

export function MySubmissions() {
  const [submissions, setSubmissions] = useState<ApplicationSubmission[] | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/applications/submissions?mine=1", {
          credentials: "include",
        });
        const data = (await response.json().catch(() => ({}))) as {
          submissions?: ApplicationSubmission[];
          error?: string;
        };
        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load your submissions.");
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
              : "Failed to load your submissions.",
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
        Loading your submissions...
      </p>
    );
  }

  if (submissions.length === 0) {
    return (
      <p className="mt-10 rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
        You haven&apos;t submitted any applications yet.{" "}
        <Link
          href="/applications"
          className="text-violet-300 hover:text-violet-200"
        >
          Browse open applications.
        </Link>
      </p>
    );
  }

  return (
    <ul className="mt-10 space-y-3">
      {submissions.map((submission) => (
        <li
          key={submission.id}
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5"
        >
          <div className="min-w-0">
            <p className="font-semibold text-white">
              {submission.applicationType}
            </p>
            <p className="mt-0.5 text-xs text-zinc-500">
              Submitted {formatDate(submission.createdAt)}
            </p>
          </div>
          <ApplicationStatusBadge status={submission.status} />
        </li>
      ))}
    </ul>
  );
}
