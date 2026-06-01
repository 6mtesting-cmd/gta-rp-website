"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import type { ApplicationType } from "@/lib/application-types";

export function ApplicationsList() {
  const [types, setTypes] = useState<ApplicationType[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/applications", {
          credentials: "include",
        });
        const data = (await response.json().catch(() => ({}))) as {
          types?: ApplicationType[];
          error?: string;
        };
        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load applications.");
        }
        if (!cancelled) setTypes(data.types ?? []);
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load applications.",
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

  if (types === null) {
    return (
      <p className="mt-10 rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
        Loading applications...
      </p>
    );
  }

  if (types.length === 0) {
    return (
      <p className="mt-10 rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
        There are no open applications right now. Check back soon.
      </p>
    );
  }

  return (
    <div className="mt-10 grid gap-4 sm:grid-cols-2">
      {types.map((type) => (
        <div
          key={type.slug}
          className="flex flex-col rounded-2xl border border-border bg-surface p-6"
        >
          {type.category ? (
            <p className="text-xs font-medium uppercase tracking-wider text-violet-400">
              {type.category}
            </p>
          ) : null}
          <h2 className="mt-1 text-lg font-semibold text-white">{type.name}</h2>
          {type.description ? (
            <p className="mt-2 flex-1 text-sm text-zinc-400">
              {type.description}
            </p>
          ) : (
            <div className="flex-1" />
          )}
          <Link
            href={`/applications/${type.slug}`}
            className="mt-5 inline-flex w-fit items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
          >
            Apply
          </Link>
        </div>
      ))}
    </div>
  );
}
