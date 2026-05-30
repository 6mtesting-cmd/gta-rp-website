"use client";

import { FormEvent, useState } from "react";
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
  "w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder:text-zinc-600 outline-none transition focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/20";

export function StaffApplicationForm() {
  const [form, setForm] = useState<StaffApplication>(initialForm);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [error, setError] = useState<string | null>(null);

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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "Something went wrong. Please try again.");
      }

      setStatus("success");
      setForm(initialForm);
    } catch (submitError) {
      setStatus("error");
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Something went wrong. Please try again.",
      );
    }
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
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Discord username" hint="Example: username or username#0000">
            <input
              className={inputClass}
              value={form.discordUsername}
              onChange={(e) => updateField("discordUsername", e.target.value)}
              placeholder="Your Discord username"
              required
            />
          </Field>
          <Field
            label="Discord ID"
            hint="Developer Mode → right-click your profile → Copy User ID. Must be exact or you won't get DMs. Also enable 'Allow direct messages from server members' in Discord Privacy settings."
          >
            <input
              className={inputClass}
              value={form.discordId}
              onChange={(e) => updateField("discordId", e.target.value)}
              placeholder="123456789012345678"
              inputMode="numeric"
              required
            />
          </Field>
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
          <div className={`${inputClass} text-zinc-300`}>{staffRole}</div>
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

      <label className="flex items-start gap-3 rounded-lg border border-white/10 bg-white/[0.02] p-4">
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
