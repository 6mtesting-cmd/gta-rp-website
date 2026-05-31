"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import type { ApplicationType } from "@/lib/application-types";

export function ApplicationTypeManager() {
  const [types, setTypes] = useState<ApplicationType[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = useCallback(async () => {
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
      setTypes(
        Array.isArray(data)
          ? (data as ApplicationType[])
          : (data.types ?? []),
      );
      setListError(null);
    } catch (error) {
      setListError(
        error instanceof Error
          ? error.message
          : "Failed to load application types.",
      );
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot fetch-on-mount; setState runs inside the async loader
    void load();
  }, [load]);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setCreateError("A name is required.");
      return;
    }

    setCreating(true);
    setCreateError(null);
    try {
      const response = await fetch("/api/applications/static", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          slug: slug.trim() || undefined,
          category: category.trim() || undefined,
          description: description.trim() || undefined,
          questions: [],
          reviewStages: [],
          isOpen: false,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to create the application type.");
      }
      setName("");
      setSlug("");
      setCategory("");
      setDescription("");
      await load();
    } catch (error) {
      setCreateError(
        error instanceof Error
          ? error.message
          : "Failed to create the application type.",
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="mt-8 space-y-8">
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-border bg-surface p-6 sm:p-8"
      >
        <h2 className="text-lg font-semibold text-white">
          Create an application type
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          New types start closed. Add questions and review stages, then open it.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="app-name"
              className="block text-sm font-medium text-zinc-300"
            >
              Name <span className="text-red-400">*</span>
            </label>
            <input
              id="app-name"
              type="text"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={creating}
              placeholder="Moderator"
              className="mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
            />
          </div>
          <div>
            <label
              htmlFor="app-slug"
              className="block text-sm font-medium text-zinc-300"
            >
              Slug
            </label>
            <input
              id="app-slug"
              type="text"
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              disabled={creating}
              placeholder="Auto-generated if blank"
              className="mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
            />
          </div>
          <div>
            <label
              htmlFor="app-category"
              className="block text-sm font-medium text-zinc-300"
            >
              Category
            </label>
            <input
              id="app-category"
              type="text"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              disabled={creating}
              placeholder="Staff team"
              className="mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="app-description"
              className="block text-sm font-medium text-zinc-300"
            >
              Description
            </label>
            <textarea
              id="app-description"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={creating}
              placeholder="Short summary shown on the applications list."
              className="mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>

        {createError ? (
          <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {createError}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={creating}
          className="mt-5 rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {creating ? "Creating..." : "Create type"}
        </button>
      </form>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">
          Existing application types
        </h2>

        {listError ? (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {listError}
          </p>
        ) : null}

        {types === null ? (
          <p className="rounded-2xl border border-border bg-surface px-4 py-8 text-center text-sm text-zinc-500">
            Loading application types...
          </p>
        ) : types.length === 0 ? (
          <p className="rounded-2xl border border-border bg-surface px-4 py-8 text-center text-sm text-zinc-500">
            No application types yet. Create one above.
          </p>
        ) : (
          <ul className="space-y-3">
            {types.map((type) => (
              <li
                key={type.slug}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-white">{type.name}</p>
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${
                        type.isOpen
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                          : "border-zinc-500/30 bg-zinc-500/10 text-zinc-400"
                      }`}
                    >
                      {type.isOpen ? "Open" : "Closed"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    /{type.slug} · {type.questions.length}{" "}
                    {type.questions.length === 1 ? "question" : "questions"}
                  </p>
                </div>
                <Link
                  href={`/admin/applications/${type.slug}`}
                  className="rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
                >
                  Edit
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
