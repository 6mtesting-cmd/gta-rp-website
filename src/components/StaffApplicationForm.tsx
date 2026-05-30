"use client";

import { FormEvent, useEffect, useState } from "react";
import { staffRole } from "@/lib/site-config";
import {
  emptyScenarioAnswers,
  scenarioQuestions,
  type ScenarioQuestionKey,
} from "@/lib/scenario-questions";
import type { StaffApplication } from "@/lib/staff-application";

const initialForm: StaffApplication = {
  discordUsername: "",
  discordId: "",
  inGameName: "",
  age: "",
  timezone: "",
  hoursPerWeek: "",
  role: staffRole,
  experience: "",
  whyStaff: "",
  ...emptyScenarioAnswers(),
  agreedToRules: false,
};

type SessionUser = {
  userId: number;
  discordId: string;
  discordUsername: string;
  displayName: string;
};

type FormStatus = "idle" | "submitting" | "success" | "error";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-zinc-200">{label}</span>
      {hint ? <span className="block text-xs text-zinc-500">{hint}</span> : null}
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-lg border border-border bg-white/5 px-4 py-3 text-white placeholder:text-zinc-600 outline-none transition focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/20";

const readOnlyClass =
  "w-full rounded-lg border border-border bg-white/[0.03] px-4 py-3 text-zinc-300";

function DiscordIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current">
      <path d="M20.317 4.369A19.791 19.791 0 0 0 16.885 3.2a13.237 13.237 0 0 0-.635 1.315 18.027 18.027 0 0 0-5.487 0 12.64 12.64 0 0 0-.635-1.315A19.736 19.736 0 0 0 3.677 4.37C1.453 7.885.863 11.337 1.088 14.731c2.063 1.524 4.062 2.451 6.013 3.061a14.978 14.978 0 0 0 1.285-2.081 12.878 12.878 0 0 1-2.032-.974c.172-.125.34-.256.502-.392 3.907 1.823 8.135 1.823 11.998 0 .163.136.33.267.502.392a12.877 12.877 0 0 1-2.031.974 14.978 14.978 0 0 0 1.285 2.081c1.951-.61 3.95-1.537 6.013-3.061.276-3.912-.474-7.327-2.223-10.362ZM8.02 13.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.419 0 1.334-.956 2.419-2.157 2.419Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.419 0 1.334-.946 2.419-2.157 2.419Z" />
    </svg>
  );
}

export function StaffApplicationForm() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [form, setForm] = useState<StaffApplication>(initialForm);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Surface an OAuth error bounced back to ?auth=error, then strip it.
    const params = new URLSearchParams(window.location.search);
    if (params.get("auth") === "error") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time post-hydration URL read
      setError(params.get("message") ?? "Discord sign-in failed.");
    }
    if (params.get("auth")) {
      window.history.replaceState({}, "", "/apply/staff");
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("/api/auth/staff", { credentials: "include" });
        if (response.ok) {
          const data = (await response.json()) as { user: SessionUser | null };
          if (active && data.user) {
            setUser(data.user);
            setForm((prev) => ({
              ...prev,
              discordUsername: data.user!.discordUsername,
              discordId: data.user!.discordId,
            }));
          }
        }
      } finally {
        if (active) setSessionLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function updateField<K extends keyof StaffApplication>(
    key: K,
    value: StaffApplication[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setStatus("submitting");
    setError(null);

    try {
      const response = await fetch("/api/apply/staff", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "Something went wrong. Please try again.");
      }

      setStatus("success");
      setForm((prev) => ({
        ...initialForm,
        discordUsername: prev.discordUsername,
        discordId: prev.discordId,
      }));
    } catch (submitError) {
      setStatus("error");
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Something went wrong. Please try again.",
      );
    }
  }

  if (sessionLoading) {
    return <p className="text-sm text-zinc-400">Loading...</p>;
  }

  if (!user) {
    return (
      <div className="space-y-5">
        <p className="text-sm text-zinc-400">
          Sign in with Discord to apply. We use your Discord account so we can
          verify who you are and contact you about your application — your
          username and ID are filled in automatically.
        </p>
        <a
          href="/api/auth/discord?returnTo=/apply/staff"
          className="flex w-full max-w-sm items-center justify-center gap-3 rounded-xl bg-[#5865F2] px-5 py-3 font-medium text-white transition hover:bg-[#4752C4]"
        >
          <DiscordIcon />
          Sign in with Discord
        </a>
        {error ? (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        ) : null}
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-2xl">
          ✓
        </div>
        <h2 className="text-xl font-semibold text-white">Application submitted</h2>
        <p className="mt-2 text-zinc-400">
          Our team will review your application and reach out on Discord if we
          move forward.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-6 rounded-lg bg-white/10 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/15"
        >
          Submit another application
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section className="space-y-5">
        <h2 className="text-lg font-semibold text-white">Basic information</h2>

        <div className="rounded-lg border border-border bg-white/[0.03] p-4">
          <div className="flex items-center gap-2 text-sm text-zinc-300">
            <DiscordIcon />
            <span>
              Applying as{" "}
              <span className="font-medium text-white">
                {user.discordUsername}
              </span>
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            Discord ID {user.discordId} · pulled from your sign-in and submitted
            automatically.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="In-game name">
            <input
              className={inputClass}
              value={form.inGameName}
              onChange={(e) => updateField("inGameName", e.target.value)}
              placeholder="Character or player name"
              required
            />
          </Field>
          <Field label="Age">
            <input
              className={inputClass}
              type="number"
              min={16}
              max={99}
              value={form.age}
              onChange={(e) => updateField("age", e.target.value)}
              placeholder="18"
              required
            />
          </Field>
          <Field label="Timezone">
            <input
              className={inputClass}
              value={form.timezone}
              onChange={(e) => updateField("timezone", e.target.value)}
              placeholder="EST, GMT, PST..."
              required
            />
          </Field>
          <Field label="Hours available per week">
            <input
              className={inputClass}
              value={form.hoursPerWeek}
              onChange={(e) => updateField("hoursPerWeek", e.target.value)}
              placeholder="10-15 hours"
              required
            />
          </Field>
        </div>
        <Field label="Role applying for">
          <div className={`${readOnlyClass}`}>{staffRole}</div>
        </Field>
      </section>

      <section className="space-y-5">
        <h2 className="text-lg font-semibold text-white">Experience</h2>
        <Field label="Previous staff or moderation experience">
          <textarea
            className={`${inputClass} min-h-28 resize-y`}
            value={form.experience}
            onChange={(e) => updateField("experience", e.target.value)}
            placeholder="Tell us about any servers you've staffed on, or relevant community experience."
            required
          />
        </Field>
        <Field label="Why do you want to join our staff team?">
          <textarea
            className={`${inputClass} min-h-28 resize-y`}
            value={form.whyStaff}
            onChange={(e) => updateField("whyStaff", e.target.value)}
            placeholder="What motivates you, and what would you bring to the team?"
            required
          />
        </Field>
      </section>

      <section className="space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-white">Scenario questions</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Take your time — short but thoughtful answers are fine. A few
            sentences per question is enough.
          </p>
        </div>
        {scenarioQuestions.map((question, index) => (
          <Field
            key={question.key}
            label={`${index + 1}. ${question.label}`}
            hint={question.hint}
          >
            <textarea
              className={`${inputClass} min-h-28 resize-y`}
              value={form[question.key]}
              onChange={(e) =>
                updateField(question.key as ScenarioQuestionKey, e.target.value)
              }
              required
            />
          </Field>
        ))}
      </section>

      <label className="flex items-start gap-3 rounded-lg border border-border bg-surface p-4">
        <input
          type="checkbox"
          checked={form.agreedToRules}
          onChange={(e) => updateField("agreedToRules", e.target.checked)}
          className="mt-1 h-4 w-4 rounded border-white/20 bg-white/5 text-violet-600 focus:ring-violet-500/30"
          required
        />
        <span className="text-sm text-zinc-400">
          I have read the server rules, understand staff expectations, and agree
          that false information may result in my application being denied.
        </span>
      </label>

      {error ? (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-4 text-base font-semibold text-white shadow-lg shadow-violet-900/30 transition hover:from-violet-500 hover:to-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {status === "submitting" ? "Submitting..." : "Submit application"}
      </button>
    </form>
  );
}
