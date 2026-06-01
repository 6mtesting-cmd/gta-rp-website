"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type { RosterSummary } from "@/lib/roster-types";

type AdminRosterManagerProps = {
  rosters: RosterSummary[];
  canDelete: boolean;
};

export function AdminRosterManager({
  rosters,
  canDelete,
}: AdminRosterManagerProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setCreateError("A roster name is required.");
      return;
    }

    setCreating(true);
    setCreateError(null);
    try {
      const response = await fetch("/api/rosters", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          description: description.trim() || undefined,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to create roster.");
      }
      setName("");
      setDescription("");
      router.refresh();
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : "Failed to create roster.",
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(roster: RosterSummary) {
    if (
      !window.confirm(
        `Delete the "${roster.name}" roster and all of its members? This cannot be undone.`,
      )
    ) {
      return;
    }

    setDeletingId(roster.id);
    setListError(null);
    try {
      const response = await fetch(`/api/rosters/${roster.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(data.error ?? "Failed to delete roster.");
      }
      router.refresh();
    } catch (error) {
      setListError(
        error instanceof Error ? error.message : "Failed to delete roster.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mt-8 space-y-8">
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-border bg-surface p-6 sm:p-8"
      >
        <h2 className="text-lg font-semibold text-white">Create a roster</h2>
        <div className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="roster-name"
              className="block text-sm font-medium text-zinc-300"
            >
              Name <span className="text-red-400">*</span>
            </label>
            <input
              id="roster-name"
              type="text"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={creating}
              placeholder="Police Department"
              className="mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
            />
          </div>
          <div>
            <label
              htmlFor="roster-description"
              className="block text-sm font-medium text-zinc-300"
            >
              Description
            </label>
            <textarea
              id="roster-description"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={creating}
              placeholder="Optional summary shown on the roster list."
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
          {creating ? "Creating..." : "Create roster"}
        </button>
      </form>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Existing rosters</h2>

        {listError ? (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {listError}
          </p>
        ) : null}

        {rosters.length === 0 ? (
          <p className="rounded-2xl border border-border bg-surface px-4 py-8 text-center text-sm text-zinc-500">
            No rosters yet. Create one above.
          </p>
        ) : (
          <ul className="space-y-3">
            {rosters.map((roster) => (
              <li
                key={roster.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-white">{roster.name}</p>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    /{roster.slug} · {roster.memberCount}{" "}
                    {roster.memberCount === 1 ? "member" : "members"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Link
                    href={`/roster?tab=${roster.slug}`}
                    className="rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
                  >
                    Manage members
                  </Link>
                  {canDelete ? (
                    <button
                      type="button"
                      disabled={deletingId === roster.id}
                      onClick={() => handleDelete(roster)}
                      className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                    >
                      {deletingId === roster.id ? "Deleting..." : "Delete"}
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
