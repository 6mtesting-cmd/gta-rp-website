"use client";

import { useCallback, useEffect, useState } from "react";

import { cn } from "@/lib/cn";
import { ERROR_CATEGORIES, ERROR_SEVERITIES } from "@/lib/error-codes";
import type { ErrorLog } from "@/lib/error-store";

const SEVERITY_CHIP: Record<string, string> = {
  low: "border-zinc-500/40 bg-zinc-500/10 text-zinc-300",
  medium: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  high: "border-orange-500/40 bg-orange-500/10 text-orange-300",
  critical: "border-red-500/40 bg-red-500/10 text-red-300",
};

const FILTER_SELECT =
  "rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-violet-500/50 focus:outline-none";

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ErrorLogTable() {
  const [errors, setErrors] = useState<ErrorLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const [category, setCategory] = useState("");
  const [severity, setSeverity] = useState("");
  const [resolved, setResolved] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (category) params.set("category", category);
      if (severity) params.set("severity", severity);
      if (resolved) params.set("resolved", resolved);

      const query = params.toString();
      const response = await fetch(
        `/api/errors${query ? `?${query}` : ""}`,
        { credentials: "include" },
      );
      const data = (await response.json().catch(() => ({}))) as {
        errors?: ErrorLog[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to load error logs.");
      }
      setErrors(data.errors ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load error logs.",
      );
    } finally {
      setLoading(false);
    }
  }, [category, severity, resolved]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot fetch-on-mount; setState runs inside the async loader
    void load();
  }, [load]);

  async function handleResolve(id: number) {
    setResolvingId(id);
    setError(null);
    try {
      const response = await fetch(`/api/errors/${id}`, {
        method: "PATCH",
        credentials: "include",
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(data.error ?? "Failed to resolve error.");
      }
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to resolve error.",
      );
    } finally {
      setResolvingId(null);
    }
  }

  return (
    <div className="mt-8 space-y-6">
      <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div>
          <label
            htmlFor="filter-category"
            className="block text-xs font-medium uppercase tracking-wider text-zinc-500"
          >
            Category
          </label>
          <select
            id="filter-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={cn("mt-1", FILTER_SELECT)}
          >
            <option value="">All</option>
            {ERROR_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="filter-severity"
            className="block text-xs font-medium uppercase tracking-wider text-zinc-500"
          >
            Severity
          </label>
          <select
            id="filter-severity"
            value={severity}
            onChange={(event) => setSeverity(event.target.value)}
            className={cn("mt-1", FILTER_SELECT)}
          >
            <option value="">All</option>
            {ERROR_SEVERITIES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="filter-resolved"
            className="block text-xs font-medium uppercase tracking-wider text-zinc-500"
          >
            Status
          </label>
          <select
            id="filter-resolved"
            value={resolved}
            onChange={(event) => setResolved(event.target.value)}
            className={cn("mt-1", FILTER_SELECT)}
          >
            <option value="">All</option>
            <option value="false">Unresolved</option>
            <option value="true">Resolved</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:text-white disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      ) : null}

      {loading && errors.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface px-4 py-8 text-center text-sm text-zinc-500">
          Loading error logs...
        </p>
      ) : errors.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface px-4 py-8 text-center text-sm text-zinc-500">
          No errors match the current filters.
        </p>
      ) : (
        <ul className="space-y-3">
          {errors.map((entry) => {
            const expanded = expandedId === entry.id;
            return (
              <li
                key={entry.id}
                className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-xs font-medium",
                          SEVERITY_CHIP[entry.severity] ??
                            SEVERITY_CHIP.low,
                        )}
                      >
                        {entry.severity}
                      </span>
                      <span className="rounded-full border border-border bg-white/[0.04] px-2 py-0.5 text-xs font-medium text-zinc-300">
                        {entry.category}
                      </span>
                      <code className="text-xs text-zinc-500">
                        {entry.code}
                      </code>
                      {entry.resolved ? (
                        <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-300">
                          Resolved
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 font-medium text-white">
                      {entry.adminMessage}
                    </p>
                    <p className="mt-0.5 text-sm text-zinc-400">
                      {entry.userMessage}
                    </p>
                    <p className="mt-1.5 text-xs text-zinc-600">
                      {formatDate(entry.createdAt)}
                      {entry.path ? ` · ${entry.path}` : ""}
                      {entry.discordId ? ` · discord:${entry.discordId}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {entry.details != null ? (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(expanded ? null : entry.id)
                        }
                        aria-expanded={expanded}
                        className="rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white"
                      >
                        {expanded ? "Hide details" : "Details"}
                      </button>
                    ) : null}
                    {!entry.resolved ? (
                      <button
                        type="button"
                        disabled={resolvingId === entry.id}
                        onClick={() => void handleResolve(entry.id)}
                        className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-50"
                      >
                        {resolvingId === entry.id
                          ? "Resolving..."
                          : "Resolve"}
                      </button>
                    ) : null}
                  </div>
                </div>

                {expanded && entry.details != null ? (
                  <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-black/40 p-3 text-xs text-zinc-400">
                    {JSON.stringify(entry.details, null, 2)}
                  </pre>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
