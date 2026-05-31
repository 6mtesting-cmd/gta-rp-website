"use client";

import { useEffect, useState } from "react";

import { roleLabel } from "@/lib/roles";

type Metrics = {
  totalUsers: number;
  activeLast7d: number;
  byRole: Record<string, number>;
  signupsByDay: { date: string; count: number }[];
};

function formatDayLabel(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-6">
      <p className="text-sm font-medium uppercase tracking-wider text-zinc-500">
        {label}
      </p>
      <p className="mt-2 text-3xl font-bold text-white">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

export function MetricsDashboard() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/metrics", {
          credentials: "include",
        });
        const data = (await response.json().catch(() => ({}))) as
          | Metrics
          | { error?: string };
        if (!response.ok) {
          throw new Error(
            ("error" in data && data.error) || "Failed to load metrics.",
          );
        }
        if (!cancelled) setMetrics(data as Metrics);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load metrics.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <p className="mt-8 rounded-2xl border border-border bg-surface px-4 py-8 text-center text-sm text-zinc-500">
        Loading metrics...
      </p>
    );
  }

  if (error || !metrics) {
    return (
      <p className="mt-8 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
        {error ?? "Failed to load metrics."}
      </p>
    );
  }

  const maxSignups = Math.max(
    1,
    ...metrics.signupsByDay.map((entry) => entry.count),
  );

  const roleEntries = Object.entries(metrics.byRole).sort(
    (a, b) => b[1] - a[1],
  );
  const maxRole = Math.max(1, ...roleEntries.map(([, count]) => count));

  return (
    <div className="mt-8 space-y-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard label="Total users" value={metrics.totalUsers} />
        <StatCard label="Active (last 7 days)" value={metrics.activeLast7d} />
      </div>

      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-white">
          Signups (last 30 days)
        </h2>
        <div className="mt-6 flex h-48 items-end gap-1">
          {metrics.signupsByDay.map((entry) => {
            const heightPct = (entry.count / maxSignups) * 100;
            return (
              <div
                key={entry.date}
                className="group relative flex flex-1 items-end justify-center"
                style={{ minWidth: 0 }}
              >
                <div
                  className="w-full rounded-t bg-gradient-to-t from-violet-600 to-fuchsia-500"
                  style={{ height: `${Math.max(heightPct, entry.count > 0 ? 4 : 1)}%` }}
                  role="img"
                  aria-label={`${formatDayLabel(entry.date)}: ${entry.count} signups`}
                />
                <span className="pointer-events-none absolute bottom-full mb-1 hidden whitespace-nowrap rounded bg-black/80 px-2 py-1 text-xs text-white group-hover:block">
                  {formatDayLabel(entry.date)}: {entry.count}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex justify-between text-xs text-zinc-600">
          <span>
            {metrics.signupsByDay.length > 0
              ? formatDayLabel(metrics.signupsByDay[0].date)
              : ""}
          </span>
          <span>
            {metrics.signupsByDay.length > 0
              ? formatDayLabel(
                  metrics.signupsByDay[metrics.signupsByDay.length - 1].date,
                )
              : ""}
          </span>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-white">Users by role</h2>
        {roleEntries.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">No users yet.</p>
        ) : (
          <ul className="mt-6 space-y-3">
            {roleEntries.map(([role, count]) => {
              const widthPct = (count / maxRole) * 100;
              const label = roleLabel(role) ?? (role === "none" ? "No role" : role);
              return (
                <li key={role}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-300">{label}</span>
                    <span className="text-zinc-500">{count}</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/[0.04]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500"
                      style={{ width: `${Math.max(widthPct, 2)}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
