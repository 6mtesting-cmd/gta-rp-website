"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { ApplicationStatusBadge } from "@/components/applications/ApplicationStatusBadge";
import { ReviewActions } from "@/components/applications/ReviewActions";
import { roleLabel } from "@/lib/roles";
import type {
  ApplicationNote,
  ApplicationReviewAction,
  ApplicationReviewHistoryEntry,
  ApplicationSubmission,
  ApplicationType,
} from "@/lib/application-types";

type ReviewDetailProps = {
  submissionId: string;
};

type ReviewDetailData = {
  submission: ApplicationSubmission;
  type: ApplicationType;
  notes?: ApplicationNote[];
  history?: ApplicationReviewHistoryEntry[];
};

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const ACTION_LABELS: Record<ApplicationReviewAction, string> = {
  requirements_met: "Requirements met",
  requirements_not_met: "Requirements not met",
  accepted: "Accepted",
  denied: "Denied",
};

// Map a review stage's action to the concrete reviewer actions it offers.
function actionsForStage(action: string): ApplicationReviewAction[] {
  if (action === "review_requirements") {
    return ["requirements_met", "requirements_not_met"];
  }
  if (action === "final_decision") {
    return ["accepted", "denied"];
  }
  return [];
}

export function ReviewDetail({ submissionId }: ReviewDetailProps) {
  const router = useRouter();
  const [data, setData] = useState<ReviewDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/applications/submissions/${encodeURIComponent(submissionId)}`,
        { credentials: "include" },
      );
      const payload = (await response.json().catch(() => ({}))) as
        | ReviewDetailData
        | { error?: string };
      if (!response.ok) {
        throw new Error(
          ("error" in payload && payload.error) ||
            "Failed to load this submission.",
        );
      }
      setData(payload as ReviewDetailData);
      setError(null);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Failed to load this submission.",
      );
    } finally {
      setLoading(false);
    }
  }, [submissionId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot fetch-on-mount; setState runs inside the async loader
    void load();
  }, [load]);

  function handleChanged() {
    void load();
    router.refresh();
  }

  if (loading) {
    return (
      <p className="rounded-2xl border border-border bg-surface px-4 py-10 text-center text-sm text-zinc-500">
        Loading submission...
      </p>
    );
  }

  if (error || !data) {
    return (
      <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
        {error ?? "Failed to load this submission."}
      </p>
    );
  }

  const { submission, type } = data;
  const notes = data.notes ?? [];
  const history = data.history ?? [];
  const questions = [...type.questions].sort((a, b) => a.order - b.order);

  const currentStage = type.reviewStages.find(
    (stage) => stage.stage === submission.currentStage,
  );
  const isTerminal =
    submission.status === "accepted" || submission.status === "denied";
  const availableActions = isTerminal
    ? []
    : currentStage
      ? actionsForStage(currentStage.action)
      : [];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Review board"
        title={type.name}
        description={type.description ?? undefined}
      />

      <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-400">
        <ApplicationStatusBadge status={submission.status} />
        <span>Stage {submission.currentStage}</span>
        {currentStage ? (
          <span>
            Reviewer:{" "}
            <span className="text-zinc-300">
              {roleLabel(currentStage.role) ?? currentStage.role}
            </span>
          </span>
        ) : null}
        <span>Submitted {formatDateTime(submission.createdAt)}</span>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Responses</h2>
        <dl className="space-y-4">
          {questions.map((question) => (
            <div
              key={question.id}
              className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
            >
              <dt className="text-sm font-medium text-zinc-300">
                {question.text}
              </dt>
              <dd className="mt-2 whitespace-pre-wrap text-sm text-zinc-400">
                {submission.responses[question.id]?.trim()
                  ? submission.responses[question.id]
                  : "—"}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <ReviewActions
        submissionId={submission.id}
        availableActions={availableActions}
        onReviewed={handleChanged}
        onNoteAdded={handleChanged}
      />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Notes</h2>
        {notes.length === 0 ? (
          <p className="rounded-2xl border border-border bg-surface px-4 py-6 text-sm text-zinc-500">
            No notes yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {notes.map((entry) => (
              <li
                key={entry.id}
                className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
              >
                <p className="whitespace-pre-wrap text-sm text-zinc-300">
                  {entry.content}
                </p>
                <p className="mt-2 text-xs text-zinc-600">
                  {formatDateTime(entry.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">History</h2>
        {history.length === 0 ? (
          <p className="rounded-2xl border border-border bg-surface px-4 py-6 text-sm text-zinc-500">
            No review history yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {history.map((entry) => (
              <li
                key={entry.id}
                className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-white">
                    {ACTION_LABELS[entry.action] ?? entry.action}
                  </p>
                  <span className="text-xs text-zinc-600">
                    Stage {entry.stage} · {formatDateTime(entry.createdAt)}
                  </span>
                </div>
                {entry.notes ? (
                  <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-400">
                    {entry.notes}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
