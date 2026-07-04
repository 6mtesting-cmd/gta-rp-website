"use client";

import { useEffect, useState } from "react";

import { ContentCard } from "@/components/layout/ContentCard";
import { cn } from "@/lib/cn";
import type { CommunityEvent } from "@/lib/community-events";
import { formatEventDate } from "@/lib/community-events";

type EventFormState = {
  title: string;
  date: string;
  time: string;
  description: string;
  location: string;
  href: string;
};

const EMPTY_FORM: EventFormState = {
  title: "",
  date: "",
  time: "",
  description: "",
  location: "",
  href: "",
};

export function EventsManager() {
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<EventFormState>(EMPTY_FORM);

  const inputClass =
    "w-full rounded-xl border border-border bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/30";

  async function loadEvents() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/events", { credentials: "include" });
      const data = (await response.json().catch(() => ({}))) as {
        events?: CommunityEvent[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to load events.");
      }
      setEvents(data.events ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load events.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadEvents();
  }, []);

  function updateField<K extends keyof EventFormState>(
    key: K,
    value: EventFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function startEdit(event: CommunityEvent) {
    if (!event.id) return;
    setEditingId(event.id);
    setForm({
      title: event.title,
      date: event.date,
      time: event.time ?? "",
      description: event.description,
      location: event.location ?? "",
      href: event.href ?? "",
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
      time: form.time,
      description: form.description,
      location: form.location,
      href: form.href,
    };

    try {
      const response = await fetch("/api/admin/events", {
        method: editingId ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { id: editingId, ...payload } : payload),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to save event.");
      }

      cancelEdit();
      setSaved(true);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save event.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this event?")) return;

    setError(null);
    try {
      const response = await fetch(`/api/admin/events?id=${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to delete event.");
      }
      if (editingId === id) cancelEdit();
      setEvents((current) => current.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete event.");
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
          Event saved.
        </p>
      ) : null}

      <ContentCard>
        <h2 className="text-lg font-semibold text-white">
          {editingId ? "Edit event" : "Add event"}
        </h2>
        <p className="mt-2 text-sm text-zinc-400">
          Events appear on the public Events page and the homepage upcoming strip.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-2">
            <label htmlFor="event-title" className="block text-sm font-medium text-zinc-300">
              Title
            </label>
            <input
              id="event-title"
              type="text"
              value={form.title}
              onChange={(event) => updateField("title", event.target.value)}
              className={inputClass}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="event-date" className="block text-sm font-medium text-zinc-300">
                Date
              </label>
              <input
                id="event-date"
                type="date"
                value={form.date}
                onChange={(event) => updateField("date", event.target.value)}
                className={inputClass}
                required
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="event-time" className="block text-sm font-medium text-zinc-300">
                Time
              </label>
              <input
                id="event-time"
                type="text"
                value={form.time}
                onChange={(event) => updateField("time", event.target.value)}
                className={inputClass}
                placeholder="7:00 PM ET"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="event-description"
              className="block text-sm font-medium text-zinc-300"
            >
              Description
            </label>
            <textarea
              id="event-description"
              value={form.description}
              onChange={(event) => updateField("description", event.target.value)}
              rows={4}
              className={cn(inputClass, "resize-y")}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="event-location"
                className="block text-sm font-medium text-zinc-300"
              >
                Location
              </label>
              <input
                id="event-location"
                type="text"
                value={form.location}
                onChange={(event) => updateField("location", event.target.value)}
                className={inputClass}
                placeholder="Discord voice stage"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="event-href" className="block text-sm font-medium text-zinc-300">
                Link
              </label>
              <input
                id="event-href"
                type="url"
                value={form.href}
                onChange={(event) => updateField("href", event.target.value)}
                className={inputClass}
                placeholder="https://discord.gg/..."
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className={cn(
                "rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500",
                saving && "cursor-not-allowed opacity-60",
              )}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Save changes"
                  : "Add event"}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-xl border border-border px-5 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/[0.04]"
              >
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      </ContentCard>

      <section>
        <h2 className="text-lg font-semibold text-white">All events</h2>
        {loading ? (
          <p className="mt-4 text-sm text-zinc-500">Loading...</p>
        ) : events.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">No events yet.</p>
        ) : (
          <div className="mt-4 grid gap-4">
            {events.map((event) => (
              <ContentCard key={event.id ?? event.slug}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-violet-400">
                      {formatEventDate(event.date)}
                      {event.time ? ` · ${event.time}` : ""}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-white">
                      {event.title}
                    </h3>
                    <p className="mt-2 text-sm text-zinc-400">{event.description}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(event)}
                      className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.04]"
                    >
                      Edit
                    </button>
                    {event.id ? (
                      <button
                        type="button"
                        onClick={() => void handleDelete(event.id!)}
                        className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/10"
                      >
                        Delete
                      </button>
                    ) : null}
                  </div>
                </div>
              </ContentCard>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
