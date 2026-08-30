"use client";

import { useEffect, useState } from "react";

import { ContentCard } from "@/components/layout/ContentCard";
import { cn } from "@/lib/cn";
import type { SiteUpdate } from "@/lib/site-updates";
import { formatUpdateDate } from "@/lib/site-updates";

type UpdateFormState = {
  title: string;
  date: string;
  summary: string;
  body: string;
};

const EMPTY_FORM: UpdateFormState = {
  title: "",
  date: "",
  summary: "",
  body: "",
};

export function UpdatesManager() {
  const [updates, setUpdates] = useState<SiteUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<UpdateFormState>(EMPTY_FORM);

  const inputClass =
    "w-full rounded-xl border border-border bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/30";

  async function loadUpdates() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/updates", {
        credentials: "include",
      });
      const data = (await response.json().catch(() => ({}))) as {
        updates?: SiteUpdate[];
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

  function updateField<K extends keyof UpdateFormState>(
    key: K,
    value: UpdateFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function startEdit(update: SiteUpdate) {
    if (!update.id) return;
    setEditingId(update.id);
    setForm({
      title: update.title,
      date: update.date,
      summary: update.summary,
      body: update.body.join("\n\n"),
    });
    setSaved(false);
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    const payload = {
      title: form.title,
      date: form.date,
      summary: form.summary,
      body: form.body,
    };

    try {
      const response = await fetch("/api/admin/updates", {
        method: editingId ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { id: editingId, ...payload } : payload),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to save update.");
      }

      cancelEdit();
      setSaved(true);
      await loadUpdates();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save update.");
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
      if (editingId === id) cancelEdit();
      await loadUpdates();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete update.");
    }
  }

  return (
    <div className="mt-8 space-y-8">
      <ContentCard>
        <h2 className="text-lg font-semibold text-white">
          {editingId ? "Edit update" : "New update"}
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <label className="block">
            <span className="text-sm text-zinc-400">Title</span>
            <input
              required
              value={form.title}
              onChange={(event) => updateField("title", event.target.value)}
              className={cn("mt-1", inputClass)}
            />
          </label>
          <label className="block">
            <span className="text-sm text-zinc-400">Date</span>
            <input
              required
              type="date"
              value={form.date}
              onChange={(event) => updateField("date", event.target.value)}
              className={cn("mt-1", inputClass)}
            />
          </label>
          <label className="block">
            <span className="text-sm text-zinc-400">Summary</span>
            <input
              required
              value={form.summary}
              onChange={(event) => updateField("summary", event.target.value)}
              className={cn("mt-1", inputClass)}
            />
          </label>
          <label className="block">
            <span className="text-sm text-zinc-400">Body</span>
            <textarea
              rows={6}
              value={form.body}
              onChange={(event) => updateField("body", event.target.value)}
              placeholder="Separate paragraphs with a blank line."
              className={cn("mt-1", inputClass)}
            />
          </label>
          {error ? (
            <p className="text-sm text-red-300">{error}</p>
          ) : saved ? (
            <p className="text-sm text-emerald-300">Saved.</p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Saving..." : editingId ? "Save changes" : "Publish"}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-lg border border-border px-4 py-2 text-sm text-zinc-300 hover:bg-white/5"
              >
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      </ContentCard>

      <div>
        <h2 className="text-lg font-semibold text-white">Published posts</h2>
        {loading ? (
          <p className="mt-4 text-sm text-zinc-500">Loading updates...</p>
        ) : updates.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">No staff posts yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {updates.map((update) => (
              <li key={update.id ?? update.slug}>
                <ContentCard className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-violet-400">
                      {formatUpdateDate(update.date)}
                    </p>
                    <h3 className="mt-1 font-semibold text-white">{update.title}</h3>
                    <p className="mt-1 text-sm text-zinc-400">{update.summary}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(update)}
                      className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/5"
                    >
                      Edit
                    </button>
                    {update.id ? (
                      <button
                        type="button"
                        onClick={() => void handleDelete(update.id!)}
                        className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20"
                      >
                        Delete
                      </button>
                    ) : null}
                  </div>
                </ContentCard>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
