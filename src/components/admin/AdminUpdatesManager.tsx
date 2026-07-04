"use client";

import { useEffect, useState } from "react";

import { ContentCard } from "@/components/layout/ContentCard";
import { cn } from "@/lib/cn";

type ManualUpdate = {
  id: number;
  slug: string;
  title: string;
  date: string;
  summary: string;
  body: string[];
};

export function AdminUpdatesManager() {
  const [updates, setUpdates] = useState<ManualUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");

  const inputClass =
    "w-full rounded-xl border border-border bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/30";

  async function loadUpdates() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/updates", { credentials: "include" });
      const data = (await response.json().catch(() => ({}))) as {
        updates?: ManualUpdate[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to load updates.");
      }
      setUpdates(data.updates ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load updates.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadUpdates();
  }, []);

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    const paragraphs = body
      .split(/\n{2,}/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);

    try {
      const response = await fetch("/api/admin/updates", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          date,
          summary,
          body: paragraphs,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to publish update.");
      }

      setTitle("");
      setDate("");
      setSummary("");
      setBody("");
      setSaved(true);
      await loadUpdates();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish update.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this update?")) return;

    setError(null);
    try {
      const response = await fetch(`/api/admin/updates?id=${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to delete update.");
      }
      setUpdates((current) => current.filter((update) => update.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete update.");
    }
  }

  return (
    <div className="mt-8 space-y-8">
      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
          Update published.
        </p>
      ) : null}

      <ContentCard>
        <h2 className="text-lg font-semibold text-white">Publish update</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Manual posts appear on the Updates page alongside deploy and seed posts.
        </p>

        <form onSubmit={handleCreate} className="mt-6 space-y-4">
          <div className="space-y-2">
            <label htmlFor="update-title" className="block text-sm font-medium text-zinc-300">
              Title
            </label>
            <input
              id="update-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className={inputClass}
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="update-date" className="block text-sm font-medium text-zinc-300">
              Date
            </label>
            <input
              id="update-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className={inputClass}
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="update-summary" className="block text-sm font-medium text-zinc-300">
              Summary
            </label>
            <input
              id="update-summary"
              type="text"
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              className={inputClass}
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="update-body" className="block text-sm font-medium text-zinc-300">
              Body
            </label>
            <textarea
              id="update-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={8}
              className={cn(inputClass, "resize-y")}
              placeholder="Separate paragraphs with a blank line."
              required
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className={cn(
              "rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500",
              saving && "cursor-not-allowed opacity-60",
            )}
          >
            {saving ? "Publishing..." : "Publish update"}
          </button>
        </form>
      </ContentCard>

      <section>
        <h2 className="text-lg font-semibold text-white">Published updates</h2>
        {loading ? (
          <p className="mt-4 text-sm text-zinc-500">Loading...</p>
        ) : updates.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">No manual updates yet.</p>
        ) : (
          <div className="mt-4 grid gap-4">
            {updates.map((update) => (
              <ContentCard key={update.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-violet-400">
                      {update.date}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-white">
                      {update.title}
                    </h3>
                    <p className="mt-2 text-sm text-zinc-400">{update.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(update.id)}
                    className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/10"
                  >
                    Delete
                  </button>
                </div>
              </ContentCard>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
