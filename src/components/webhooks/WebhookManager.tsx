"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/cn";
import {
  WEBHOOK_EVENTS,
  WEBHOOK_EVENT_LABELS,
  type Webhook,
  type WebhookEvent,
} from "@/lib/webhook-types";
import { WebhookEmbedPreview } from "./WebhookEmbedPreview";

type ApiList = { webhooks?: Webhook[]; error?: string };
type ApiOne = { webhook?: Webhook; error?: string };

function toggleEvent(events: WebhookEvent[], event: WebhookEvent): WebhookEvent[] {
  return events.includes(event)
    ? events.filter((value) => value !== event)
    : [...events, event];
}

// One-click event bundles for the common channels.
const WEBHOOK_PRESETS: { label: string; events: WebhookEvent[] }[] = [
  { label: "Member log", events: ["member.joined"] },
  {
    label: "Roster log",
    events: ["roster.member_added", "roster.member_removed"],
  },
  { label: "Audit log", events: ["permissions.changed", "settings.changed"] },
  { label: "Error alerts", events: ["error.logged"] },
  {
    label: "Applications log",
    events: [
      "application.submitted",
      "application.accepted",
      "application.denied",
    ],
  },
  { label: "Everything", events: [...WEBHOOK_EVENTS] },
];

export function WebhookManager() {
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Create form state.
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<WebhookEvent[]>([]);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Per-webhook transient test result message.
  const [testResult, setTestResult] = useState<Record<number, string>>({});

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/webhooks", {
          credentials: "include",
        });
        const data = (await response.json().catch(() => ({}))) as ApiList;
        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load webhooks.");
        }
        if (cancelled) return;
        setWebhooks(data.webhooks ?? []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load webhooks.",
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

  function applyPreset(preset: { label: string; events: WebhookEvent[] }) {
    setEvents(preset.events);
    setName((current) => (current.trim() ? current : preset.label));
  }

  async function handleCreate(submitEvent: React.FormEvent) {
    submitEvent.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      const response = await fetch("/api/webhooks", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, url, events }),
      });
      const data = (await response.json().catch(() => ({}))) as ApiOne;
      if (!response.ok || !data.webhook) {
        throw new Error(data.error ?? "Failed to create webhook.");
      }
      setWebhooks((current) => [data.webhook as Webhook, ...current]);
      setName("");
      setUrl("");
      setEvents([]);
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Failed to create webhook.",
      );
    } finally {
      setCreating(false);
    }
  }

  async function patchWebhook(id: number, patch: Partial<Webhook>) {
    setBusyId(id);
    setError(null);
    try {
      const response = await fetch(`/api/webhooks/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await response.json().catch(() => ({}))) as ApiOne;
      if (!response.ok || !data.webhook) {
        throw new Error(data.error ?? "Failed to update webhook.");
      }
      const updated = data.webhook;
      setWebhooks((current) =>
        current.map((hook) => (hook.id === id ? updated : hook)),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update webhook.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this webhook? This cannot be undone.")) return;
    setBusyId(id);
    setError(null);
    try {
      const response = await fetch(`/api/webhooks/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as ApiOne;
        throw new Error(data.error ?? "Failed to delete webhook.");
      }
      setWebhooks((current) => current.filter((hook) => hook.id !== id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete webhook.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleTest(id: number) {
    setBusyId(id);
    setTestResult((current) => ({ ...current, [id]: "" }));
    try {
      const response = await fetch(`/api/webhooks/${id}/test`, {
        method: "POST",
        credentials: "include",
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to send test.");
      }
      setTestResult((current) => ({
        ...current,
        [id]: data.ok ? "Test sent." : "Test failed — check the URL.",
      }));
    } catch (err) {
      setTestResult((current) => ({
        ...current,
        [id]: err instanceof Error ? err.message : "Failed to send test.",
      }));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mt-8 space-y-8">
      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      ) : null}

      {/* Create form */}
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-white">Add a webhook</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Paste a Discord webhook URL and pick the events that should post to it.
        </p>

        <form onSubmit={handleCreate} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="webhook-name"
              className="block text-sm font-medium text-zinc-300"
            >
              Name
            </label>
            <input
              id="webhook-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Staff applications channel"
              className="mt-1 w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
            />
          </div>

          <div>
            <label
              htmlFor="webhook-url"
              className="block text-sm font-medium text-zinc-300"
            >
              Discord webhook URL
            </label>
            <input
              id="webhook-url"
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://discord.com/api/webhooks/..."
              className="mt-1 w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
            />
          </div>

          <div>
            <p className="text-sm font-medium text-zinc-300">Presets</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {WEBHOOK_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="rounded-lg border border-border bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-zinc-600">
              Quick-fill the events for a common channel (also names it if blank).
            </p>
          </div>

          <fieldset>
            <legend className="text-sm font-medium text-zinc-300">Events</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {WEBHOOK_EVENTS.map((event) => (
                <label
                  key={event}
                  className="flex items-center gap-2 text-sm text-zinc-300"
                >
                  <input
                    type="checkbox"
                    checked={events.includes(event)}
                    onChange={() =>
                      setEvents((current) => toggleEvent(current, event))
                    }
                    className="h-4 w-4 rounded border-border bg-white/[0.04] text-violet-500 focus:ring-2 focus:ring-violet-500/50 focus:ring-offset-0"
                  />
                  {WEBHOOK_EVENT_LABELS[event]}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
              Preview
            </p>
            <WebhookEmbedPreview
              title={name || "Application submitted"}
              description="A sample of what this webhook will post to Discord."
              footer="Community website"
              fields={[
                { name: "Applicant", value: "Example User", inline: true },
                { name: "Type", value: "Moderator Application", inline: true },
              ]}
            />
          </div>

          {createError ? (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {createError}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={creating}
            className={cn(
              "rounded-xl bg-[#5865F2] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#4752C4]",
              creating && "opacity-50",
            )}
          >
            {creating ? "Creating..." : "Add webhook"}
          </button>
        </form>
      </div>

      {/* Existing webhooks */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Configured webhooks</h2>

        {loading ? (
          <p className="rounded-2xl border border-border bg-surface px-4 py-8 text-center text-sm text-zinc-500">
            Loading webhooks...
          </p>
        ) : webhooks.length === 0 ? (
          <p className="rounded-2xl border border-border bg-surface px-4 py-8 text-center text-sm text-zinc-500">
            No webhooks yet. Add one above.
          </p>
        ) : (
          <ul className="space-y-4">
            {webhooks.map((webhook) => {
              const busy = busyId === webhook.id;
              return (
                <li
                  key={webhook.id}
                  className="rounded-2xl border border-border bg-surface p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-white">{webhook.name}</p>
                      <p className="mt-0.5 truncate text-xs text-zinc-500">
                        {webhook.url}
                      </p>
                    </div>
                    <label className="flex shrink-0 items-center gap-2 text-sm text-zinc-300">
                      <input
                        type="checkbox"
                        checked={webhook.enabled}
                        disabled={busy}
                        onChange={(event) =>
                          void patchWebhook(webhook.id, {
                            enabled: event.target.checked,
                          })
                        }
                        className="h-4 w-4 rounded border-border bg-white/[0.04] text-violet-500 focus:ring-2 focus:ring-violet-500/50 focus:ring-offset-0"
                      />
                      Enabled
                    </label>
                  </div>

                  <div className="mt-4">
                    <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                      Events
                    </p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {WEBHOOK_EVENTS.map((event) => (
                        <label
                          key={event}
                          className="flex items-center gap-2 text-sm text-zinc-300"
                        >
                          <input
                            type="checkbox"
                            checked={webhook.events.includes(event)}
                            disabled={busy}
                            onChange={() =>
                              void patchWebhook(webhook.id, {
                                events: toggleEvent(webhook.events, event),
                              })
                            }
                            className="h-4 w-4 rounded border-border bg-white/[0.04] text-violet-500 focus:ring-2 focus:ring-violet-500/50 focus:ring-offset-0"
                          />
                          {WEBHOOK_EVENT_LABELS[event]}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void handleTest(webhook.id)}
                      disabled={busy}
                      className={cn(
                        "rounded-xl border border-border bg-white/[0.04] px-4 py-2 text-sm font-medium text-zinc-200 transition hover:bg-white/[0.08]",
                        busy && "opacity-50",
                      )}
                    >
                      Send test
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(webhook.id)}
                      disabled={busy}
                      className={cn(
                        "rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/20",
                        busy && "opacity-50",
                      )}
                    >
                      Delete
                    </button>
                    {testResult[webhook.id] ? (
                      <span className="text-sm text-zinc-400">
                        {testResult[webhook.id]}
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
