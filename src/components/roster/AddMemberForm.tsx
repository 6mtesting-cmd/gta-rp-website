"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type AddMemberFormProps = {
  rosterId: number;
};

export function AddMemberForm({ rosterId }: AddMemberFormProps) {
  const router = useRouter();
  const [discordId, setDiscordId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = discordId.trim();
    if (!trimmed) {
      setError("Enter a Discord ID.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/api/rosters/${rosterId}/members`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ discordId: trimmed }),
      });

      if (response.status === 409) {
        setError("That member is already on this roster.");
        return;
      }

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        rank?: string | null;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to add member.");
      }

      setSuccess(
        data.rank
          ? `Member added with rank ${data.rank}.`
          : "Member added.",
      );
      setDiscordId("");
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Failed to add member.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
    >
      <label
        htmlFor={`add-member-${rosterId}`}
        className="block text-sm font-medium text-zinc-300"
      >
        Add member by Discord ID
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input
          id={`add-member-${rosterId}`}
          name="discordId"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="123456789012345678"
          value={discordId}
          onChange={(event) => setDiscordId(event.target.value)}
          disabled={submitting}
          className="w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50 sm:max-w-xs"
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {submitting ? "Adding..." : "Add member"}
        </button>
      </div>

      {error ? (
        <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
          {success}
        </p>
      ) : null}
    </form>
  );
}
