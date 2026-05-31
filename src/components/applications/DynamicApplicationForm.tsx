"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
import { ContentCard } from "@/components/layout/ContentCard";
import type {
  ApplicationDraft,
  ApplicationQuestion,
  ApplicationType,
} from "@/lib/application-types";

type DynamicApplicationFormProps = {
  slug: string;
};

type LoadState = "loading" | "ready" | "missing" | "error";

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50";

const AUTOSAVE_DELAY = 800;

export function DynamicApplicationForm({ slug }: DynamicApplicationFormProps) {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [type, setType] = useState<ApplicationType | null>(null);
  const [responses, setResponses] = useState<Record<string, string>>({});

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [succeeded, setSucceeded] = useState(false);

  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">(
    "idle",
  );

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestResponses = useRef<Record<string, string>>({});

  // Load the question schema and any saved draft.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [typeResponse, draftResponse] = await Promise.all([
          fetch(`/api/applications/${encodeURIComponent(slug)}`, {
            credentials: "include",
          }),
          fetch(
            `/api/applications/drafts?type=${encodeURIComponent(slug)}`,
            { credentials: "include" },
          ),
        ]);

        if (typeResponse.status === 404) {
          if (!cancelled) setLoadState("missing");
          return;
        }
        const typeData = (await typeResponse.json().catch(() => ({}))) as {
          type?: ApplicationType;
          error?: string;
        };
        if (!typeResponse.ok) {
          throw new Error(
            typeData.error || "Failed to load this application.",
          );
        }
        if (!typeData.type) {
          if (!cancelled) setLoadState("missing");
          return;
        }

        const draftData = draftResponse.ok
          ? ((await draftResponse.json().catch(() => null)) as {
              draft?: ApplicationDraft | null;
            } | null)
          : null;

        if (cancelled) return;
        setType(typeData.type);
        const initial = draftData?.draft?.responses ?? {};
        setResponses(initial);
        latestResponses.current = initial;
        setLoadState("ready");
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Failed to load this application.",
          );
          setLoadState("error");
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const scheduleSave = useCallback(
    (next: Record<string, string>) => {
      latestResponses.current = next;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(async () => {
        setSaveState("saving");
        try {
          const response = await fetch("/api/applications/drafts", {
            method: "PUT",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: slug,
              responses: latestResponses.current,
            }),
          });
          setSaveState(response.ok ? "saved" : "idle");
        } catch {
          setSaveState("idle");
        }
      }, AUTOSAVE_DELAY);
    },
    [slug],
  );

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  function setAnswer(questionId: string, value: string) {
    setResponses((current) => {
      const next = { ...current, [questionId]: value };
      scheduleSave(next);
      return next;
    });
    setFieldErrors((current) => {
      if (!current[questionId]) return current;
      const next = { ...current };
      delete next[questionId];
      return next;
    });
    setSaveState("idle");
  }

  function validate(questions: ApplicationQuestion[]): boolean {
    const errors: Record<string, string> = {};
    for (const question of questions) {
      const value = (responses[question.id] ?? "").trim();
      if (question.required && value.length === 0) {
        errors[question.id] = "This field is required.";
        continue;
      }
      if (
        value.length > 0 &&
        typeof question.minLength === "number" &&
        value.length < question.minLength
      ) {
        errors[question.id] =
          `Must be at least ${question.minLength} characters.`;
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!type) return;
    setSubmitError(null);

    if (!validate(type.questions)) {
      setSubmitError("Please fix the highlighted fields before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(
        `/api/applications/${encodeURIComponent(slug)}`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ responses }),
        },
      );

      if (response.ok) {
        setSucceeded(true);
        return;
      }

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (response.status === 409) {
        setSubmitError(
          data.error ?? "You already have a submission for this application.",
        );
      } else if (response.status === 403) {
        setSubmitError(
          data.error ?? "You are not eligible to submit this application.",
        );
      } else if (response.status === 401) {
        setSubmitError("Your session has expired. Please sign in again.");
      } else if (response.status === 400) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        setSubmitError(
          data.error ?? "Some answers were invalid. Please review and retry.",
        );
      } else {
        setSubmitError(data.error ?? "Failed to submit your application.");
      }
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Failed to submit your application.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loadState === "loading") {
    return (
      <p className="rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
        Loading application...
      </p>
    );
  }

  if (loadState === "missing") {
    return (
      <>
        <PageHeader eyebrow="Application" title="Not available" />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-300">
              This application is closed or no longer exists.
            </p>
            <Link
              href="/applications"
              className="mt-5 inline-block text-sm text-violet-300 hover:text-violet-200"
            >
              Back to applications
            </Link>
          </ContentCard>
        </div>
      </>
    );
  }

  if (loadState === "error" || !type) {
    return (
      <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
        {loadError ?? "Failed to load this application."}
      </p>
    );
  }

  if (succeeded) {
    return (
      <>
        <PageHeader eyebrow="Application" title="Application submitted" />
        <ContentCard className="mt-10">
          <p className="text-sm text-zinc-300">
            Thanks — your {type.name} application has been received. You can
            track its status on your submissions page.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/applications/status"
              className="rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
            >
              View my submissions
            </Link>
            <Link
              href="/applications"
              className="rounded-lg border border-border bg-white/[0.04] px-4 py-2 text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
            >
              Back to applications
            </Link>
          </div>
        </ContentCard>
      </>
    );
  }

  const questions = [...(type.questions ?? [])].sort(
    (a, b) => a.order - b.order,
  );

  return (
    <>
      <PageHeader
        eyebrow={type.category ?? "Application"}
        title={type.name}
        description={type.description ?? undefined}
      />

      {type.requirements ? (
        <div className="mt-8 rounded-2xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-white">Requirements</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-400">
            {type.requirements}
          </p>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        {questions.map((question) => (
          <QuestionField
            key={question.id}
            question={question}
            value={responses[question.id] ?? ""}
            error={fieldErrors[question.id]}
            disabled={submitting}
            onChange={(value) => setAnswer(question.id, value)}
          />
        ))}

        {submitError ? (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {submitError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit application"}
          </button>
          <span
            className="text-xs text-zinc-500"
            aria-live="polite"
            role="status"
          >
            {saveState === "saving"
              ? "Saving draft..."
              : saveState === "saved"
                ? "Draft saved"
                : ""}
          </span>
        </div>
      </form>
    </>
  );
}

type QuestionFieldProps = {
  question: ApplicationQuestion;
  value: string;
  error?: string;
  disabled: boolean;
  onChange: (value: string) => void;
};

function QuestionField({
  question,
  value,
  error,
  disabled,
  onChange,
}: QuestionFieldProps) {
  const fieldId = `question-${question.id}`;
  const describedBy: string[] = [];
  if (question.hint) describedBy.push(`${fieldId}-hint`);
  if (error) describedBy.push(`${fieldId}-error`);
  const describedByValue =
    describedBy.length > 0 ? describedBy.join(" ") : undefined;

  if (question.type === "checkbox") {
    return (
      <div>
        <label
          htmlFor={fieldId}
          className="flex items-start gap-3 text-sm text-zinc-300"
        >
          <input
            id={fieldId}
            type="checkbox"
            checked={value === "true"}
            onChange={(event) =>
              onChange(event.target.checked ? "true" : "false")
            }
            disabled={disabled}
            aria-describedby={describedByValue}
            className="mt-0.5 h-4 w-4 rounded border-border bg-white/[0.04] accent-violet-500 disabled:opacity-50"
          />
          <span>
            {question.text}
            {question.required ? (
              <span className="text-red-400"> *</span>
            ) : null}
          </span>
        </label>
        {question.hint ? (
          <p id={`${fieldId}-hint`} className="mt-1 text-xs text-zinc-500">
            {question.hint}
          </p>
        ) : null}
        {error ? (
          <p id={`${fieldId}-error`} className="mt-1 text-xs text-red-300">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <label
        htmlFor={fieldId}
        className="block text-sm font-medium text-zinc-300"
      >
        {question.text}
        {question.required ? <span className="text-red-400"> *</span> : null}
      </label>

      {question.type === "long_text" ? (
        <textarea
          id={fieldId}
          rows={5}
          value={value}
          required={question.required}
          minLength={question.minLength}
          maxLength={question.maxLength}
          disabled={disabled}
          aria-describedby={describedByValue}
          onChange={(event) => onChange(event.target.value)}
          className={FIELD_CLASS}
        />
      ) : question.type === "number" ? (
        <input
          id={fieldId}
          type="number"
          value={value}
          required={question.required}
          disabled={disabled}
          aria-describedby={describedByValue}
          onChange={(event) => onChange(event.target.value)}
          className={FIELD_CLASS}
        />
      ) : question.type === "select" ? (
        <select
          id={fieldId}
          value={value}
          required={question.required}
          disabled={disabled}
          aria-describedby={describedByValue}
          onChange={(event) => onChange(event.target.value)}
          className={FIELD_CLASS}
        >
          <option value="">Select an option...</option>
          {(question.options ?? []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={fieldId}
          type="text"
          value={value}
          required={question.required}
          minLength={question.minLength}
          maxLength={question.maxLength}
          disabled={disabled}
          aria-describedby={describedByValue}
          onChange={(event) => onChange(event.target.value)}
          className={FIELD_CLASS}
        />
      )}

      {question.hint ? (
        <p id={`${fieldId}-hint`} className="mt-1 text-xs text-zinc-500">
          {question.hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${fieldId}-error`} className="mt-1 text-xs text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
