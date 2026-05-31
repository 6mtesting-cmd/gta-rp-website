"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
import { QuestionBuilder } from "@/components/applications/QuestionBuilder";
import type {
  ApplicationQuestion,
  ApplicationType,
} from "@/lib/application-types";

type ApplicationTypeEditorProps = {
  slug: string;
};

type LoadState = "loading" | "ready" | "missing" | "error";

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50";

export function ApplicationTypeEditor({ slug }: ApplicationTypeEditorProps) {
  const router = useRouter();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");
  const [discordChannelId, setDiscordChannelId] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [questions, setQuestions] = useState<ApplicationQuestion[]>([]);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [deleting, setDeleting] = useState(false);

  const hydrate = useCallback((type: ApplicationType) => {
    setName(type.name);
    setCategory(type.category ?? "");
    setDescription(type.description ?? "");
    setRequirements(type.requirements ?? "");
    setDiscordChannelId(type.discordChannelId ?? "");
    setIsOpen(type.isOpen);
    setQuestions(
      [...type.questions].sort((a, b) => a.order - b.order),
    );
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/applications/static", {
          credentials: "include",
        });
        const data = (await response.json().catch(() => ({}))) as {
          types?: ApplicationType[];
          error?: string;
        };
        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load application types.");
        }
        const list = Array.isArray(data)
          ? (data as ApplicationType[])
          : (data.types ?? []);
        const type = list.find((item) => item.slug === slug);
        if (cancelled) return;
        if (!type) {
          setLoadState("missing");
          return;
        }
        hydrate(type);
        setLoadState("ready");
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Failed to load this application type.",
          );
          setLoadState("error");
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [slug, hydrate]);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      const response = await fetch(
        `/api/applications/static/${encodeURIComponent(slug)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            category: category.trim() || null,
            description: description.trim() || null,
            requirements: requirements.trim() || null,
            discordChannelId: discordChannelId.trim() || null,
            questions,
            isOpen,
          }),
        },
      );
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to save changes.");
      }
      setSaved(true);
      router.refresh();
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Failed to save changes.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        `Delete the "${name || slug}" application type? This cannot be undone.`,
      )
    ) {
      return;
    }
    setDeleting(true);
    setSaveError(null);
    try {
      const response = await fetch(
        `/api/applications/static/${encodeURIComponent(slug)}`,
        { method: "DELETE", credentials: "include" },
      );
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(data.error ?? "Failed to delete this type.");
      }
      router.push("/admin/applications");
      router.refresh();
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Failed to delete this type.",
      );
      setDeleting(false);
    }
  }

  if (loadState === "loading") {
    return (
      <p className="mt-10 rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
        Loading application type...
      </p>
    );
  }

  if (loadState === "missing") {
    return (
      <div className="mt-10 max-w-md rounded-2xl border border-border bg-surface p-6">
        <p className="text-sm text-zinc-300">
          That application type could not be found.
        </p>
        <Link
          href="/admin/applications"
          className="mt-5 inline-block text-sm text-violet-300 hover:text-violet-200"
        >
          Back to applications
        </Link>
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <p className="mt-10 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
        {loadError ?? "Failed to load this application type."}
      </p>
    );
  }

  const busy = saving || deleting;

  return (
    <>
      <div className="mb-2">
        <Link
          href="/admin/applications"
          className="text-sm text-violet-300 hover:text-violet-200"
        >
          &larr; Back to applications
        </Link>
      </div>
      <PageHeader
        eyebrow="Admin"
        title={`Edit: ${name || slug}`}
        description={`/${slug}`}
      />

      <form onSubmit={handleSave} className="mt-8 space-y-8">
        <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-white">Details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-name"
                className="block text-sm font-medium text-zinc-300"
              >
                Name <span className="text-red-400">*</span>
              </label>
              <input
                id="edit-name"
                type="text"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={busy}
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor="edit-category"
                className="block text-sm font-medium text-zinc-300"
              >
                Category
              </label>
              <input
                id="edit-category"
                type="text"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                disabled={busy}
                className={FIELD_CLASS}
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="edit-description"
                className="block text-sm font-medium text-zinc-300"
              >
                Description
              </label>
              <textarea
                id="edit-description"
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                disabled={busy}
                className={FIELD_CLASS}
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="edit-requirements"
                className="block text-sm font-medium text-zinc-300"
              >
                Requirements
              </label>
              <textarea
                id="edit-requirements"
                rows={3}
                value={requirements}
                onChange={(event) => setRequirements(event.target.value)}
                disabled={busy}
                placeholder="Shown to applicants before the questions."
                className={FIELD_CLASS}
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="edit-discord-channel"
                className="block text-sm font-medium text-zinc-300"
              >
                Discord channel ID
              </label>
              <input
                id="edit-discord-channel"
                type="text"
                inputMode="numeric"
                value={discordChannelId}
                onChange={(event) => setDiscordChannelId(event.target.value)}
                disabled={busy}
                placeholder="e.g. 123456789012345678 — bot posts submissions here (blank = off)"
                className={FIELD_CLASS}
              />
              <p className="mt-1 text-xs text-zinc-600">
                The bot posts each submission here with Accept/Deny buttons and
                recolors it on a decision. Enable Developer Mode in Discord, then
                right-click the channel → Copy Channel ID.
              </p>
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="edit-open"
                className="flex items-center gap-2 text-sm text-zinc-300"
              >
                <input
                  id="edit-open"
                  type="checkbox"
                  checked={isOpen}
                  onChange={(event) => setIsOpen(event.target.checked)}
                  disabled={busy}
                  className="h-4 w-4 rounded border-border bg-white/[0.04] accent-violet-500 disabled:opacity-50"
                />
                Open for submissions
              </label>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <QuestionBuilder
            questions={questions}
            onChange={setQuestions}
            disabled={busy}
          />
        </section>

        {saveError ? (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {saveError}
          </p>
        ) : null}
        {saved ? (
          <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
            Changes saved.
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={busy}
            className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
          >
            {deleting ? "Deleting..." : "Delete type"}
          </button>
        </div>
      </form>
    </>
  );
}
