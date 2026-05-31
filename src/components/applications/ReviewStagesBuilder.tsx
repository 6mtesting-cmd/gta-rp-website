"use client";

import type {
  ReviewStage,
  ReviewStageAction,
} from "@/lib/application-types";
import { ROLE_HIERARCHY, formatRoleDisplay } from "@/lib/roles";

type ReviewStagesBuilderProps = {
  stages: ReviewStage[];
  onChange: (stages: ReviewStage[]) => void;
  disabled?: boolean;
};

const STAGE_ACTIONS: { value: ReviewStageAction; label: string }[] = [
  { value: "review_requirements", label: "Review requirements" },
  { value: "final_decision", label: "Final decision" },
];

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-violet-500/50 focus:outline-none disabled:opacity-50";

// Stage numbers always reflect order (1-based) so they stay consistent.
function renumber(stages: ReviewStage[]): ReviewStage[] {
  return stages.map((stage, index) => ({ ...stage, stage: index + 1 }));
}

export function ReviewStagesBuilder({
  stages,
  onChange,
  disabled,
}: ReviewStagesBuilderProps) {
  function update(index: number, patch: Partial<ReviewStage>) {
    onChange(
      renumber(
        stages.map((stage, i) => (i === index ? { ...stage, ...patch } : stage)),
      ),
    );
  }

  function add() {
    const stage: ReviewStage = {
      stage: stages.length + 1,
      role: "MODERATOR",
      action: "review_requirements",
    };
    onChange(renumber([...stages, stage]));
  }

  function remove(index: number) {
    onChange(renumber(stages.filter((_, i) => i !== index)));
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= stages.length) return;
    const next = [...stages];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(renumber(next));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Review stages</h3>
        <button
          type="button"
          onClick={add}
          disabled={disabled}
          className="rounded-lg border border-border bg-white/[0.04] px-3 py-1.5 text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:text-white disabled:opacity-50"
        >
          Add stage
        </button>
      </div>

      {stages.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface px-4 py-6 text-center text-sm text-zinc-500">
          No review stages yet. Add at least one for reviewers to act on.
        </p>
      ) : (
        <ul className="space-y-4">
          {stages.map((stage, index) => {
            const base = `review-stage-${index}`;
            return (
              <li
                key={index}
                className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-zinc-500">
                    Stage {index + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => move(index, -1)}
                      disabled={disabled || index === 0}
                      aria-label="Move stage up"
                      className="rounded-md border border-border bg-white/[0.04] px-2 py-1 text-xs text-zinc-300 transition hover:text-white disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, 1)}
                      disabled={disabled || index === stages.length - 1}
                      aria-label="Move stage down"
                      className="rounded-md border border-border bg-white/[0.04] px-2 py-1 text-xs text-zinc-300 transition hover:text-white disabled:opacity-30"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      disabled={disabled}
                      className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1 text-xs font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`${base}-role`}
                      className="block text-xs font-medium text-zinc-400"
                    >
                      Reviewer role
                    </label>
                    <select
                      id={`${base}-role`}
                      value={stage.role}
                      onChange={(event) =>
                        update(index, { role: event.target.value })
                      }
                      disabled={disabled}
                      className={FIELD_CLASS}
                    >
                      {ROLE_HIERARCHY.map((role) => (
                        <option key={role} value={role}>
                          {formatRoleDisplay(role)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`${base}-action`}
                      className="block text-xs font-medium text-zinc-400"
                    >
                      Action
                    </label>
                    <select
                      id={`${base}-action`}
                      value={stage.action}
                      onChange={(event) =>
                        update(index, {
                          action: event.target.value as ReviewStageAction,
                        })
                      }
                      disabled={disabled}
                      className={FIELD_CLASS}
                    >
                      {STAGE_ACTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
