"use client";

import type {
  ApplicationQuestion,
  QuestionType,
} from "@/lib/application-types";

type QuestionBuilderProps = {
  questions: ApplicationQuestion[];
  onChange: (questions: ApplicationQuestion[]) => void;
  disabled?: boolean;
};

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "short_text", label: "Short text" },
  { value: "long_text", label: "Long text" },
  { value: "number", label: "Number" },
  { value: "select", label: "Select (dropdown)" },
  { value: "checkbox", label: "Checkbox" },
];

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none disabled:opacity-50";

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `q-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

// Always normalize `order` to the array index so it matches display order.
function reorder(questions: ApplicationQuestion[]): ApplicationQuestion[] {
  return questions.map((question, index) => ({ ...question, order: index }));
}

export function QuestionBuilder({
  questions,
  onChange,
  disabled,
}: QuestionBuilderProps) {
  function update(index: number, patch: Partial<ApplicationQuestion>) {
    onChange(
      reorder(
        questions.map((question, i) =>
          i === index ? { ...question, ...patch } : question,
        ),
      ),
    );
  }

  function add() {
    const question: ApplicationQuestion = {
      id: newId(),
      text: "",
      type: "short_text",
      required: false,
      order: questions.length,
    };
    onChange(reorder([...questions, question]));
  }

  function remove(index: number) {
    onChange(reorder(questions.filter((_, i) => i !== index)));
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(reorder(next));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Questions</h3>
        <button
          type="button"
          onClick={add}
          disabled={disabled}
          className="rounded-lg border border-border bg-white/[0.04] px-3 py-1.5 text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:text-white disabled:opacity-50"
        >
          Add question
        </button>
      </div>

      {questions.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface px-4 py-6 text-center text-sm text-zinc-500">
          No questions yet. Add one to start building the form.
        </p>
      ) : (
        <ul className="space-y-4">
          {questions.map((question, index) => {
            const base = `question-builder-${index}`;
            return (
              <li
                key={question.id}
                className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-zinc-500">
                    Question {index + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => move(index, -1)}
                      disabled={disabled || index === 0}
                      aria-label="Move question up"
                      className="rounded-md border border-border bg-white/[0.04] px-2 py-1 text-xs text-zinc-300 transition hover:text-white disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, 1)}
                      disabled={disabled || index === questions.length - 1}
                      aria-label="Move question down"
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
                  <div className="sm:col-span-2">
                    <label
                      htmlFor={`${base}-text`}
                      className="block text-xs font-medium text-zinc-400"
                    >
                      Question text
                    </label>
                    <input
                      id={`${base}-text`}
                      type="text"
                      value={question.text}
                      onChange={(event) =>
                        update(index, { text: event.target.value })
                      }
                      disabled={disabled}
                      placeholder="What would you like to ask?"
                      className={FIELD_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`${base}-type`}
                      className="block text-xs font-medium text-zinc-400"
                    >
                      Type
                    </label>
                    <select
                      id={`${base}-type`}
                      value={question.type}
                      onChange={(event) =>
                        update(index, {
                          type: event.target.value as QuestionType,
                        })
                      }
                      disabled={disabled}
                      className={FIELD_CLASS}
                    >
                      {QUESTION_TYPES.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-end">
                    <label
                      htmlFor={`${base}-required`}
                      className="flex items-center gap-2 text-sm text-zinc-300"
                    >
                      <input
                        id={`${base}-required`}
                        type="checkbox"
                        checked={question.required}
                        onChange={(event) =>
                          update(index, { required: event.target.checked })
                        }
                        disabled={disabled}
                        className="h-4 w-4 rounded border-border bg-white/[0.04] accent-violet-500 disabled:opacity-50"
                      />
                      Required
                    </label>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor={`${base}-hint`}
                      className="block text-xs font-medium text-zinc-400"
                    >
                      Hint (optional)
                    </label>
                    <input
                      id={`${base}-hint`}
                      type="text"
                      value={question.hint ?? ""}
                      onChange={(event) =>
                        update(index, {
                          hint: event.target.value || undefined,
                        })
                      }
                      disabled={disabled}
                      placeholder="Helper text shown under the field."
                      className={FIELD_CLASS}
                    />
                  </div>

                  {question.type === "select" ? (
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`${base}-options`}
                        className="block text-xs font-medium text-zinc-400"
                      >
                        Options (one per line)
                      </label>
                      <textarea
                        id={`${base}-options`}
                        rows={3}
                        value={(question.options ?? []).join("\n")}
                        onChange={(event) =>
                          update(index, {
                            options: event.target.value
                              .split("\n")
                              .map((option) => option.trim())
                              .filter((option) => option.length > 0),
                          })
                        }
                        disabled={disabled}
                        placeholder={"Option one\nOption two"}
                        className={FIELD_CLASS}
                      />
                    </div>
                  ) : null}

                  {question.type === "short_text" ||
                  question.type === "long_text" ? (
                    <>
                      <div>
                        <label
                          htmlFor={`${base}-min`}
                          className="block text-xs font-medium text-zinc-400"
                        >
                          Min length
                        </label>
                        <input
                          id={`${base}-min`}
                          type="number"
                          min={0}
                          value={question.minLength ?? ""}
                          onChange={(event) =>
                            update(index, {
                              minLength:
                                event.target.value === ""
                                  ? undefined
                                  : Math.max(
                                      0,
                                      event.target.valueAsNumber || 0,
                                    ),
                            })
                          }
                          disabled={disabled}
                          className={FIELD_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`${base}-max`}
                          className="block text-xs font-medium text-zinc-400"
                        >
                          Max length
                        </label>
                        <input
                          id={`${base}-max`}
                          type="number"
                          min={0}
                          value={question.maxLength ?? ""}
                          onChange={(event) =>
                            update(index, {
                              maxLength:
                                event.target.value === ""
                                  ? undefined
                                  : Math.max(
                                      0,
                                      event.target.valueAsNumber || 0,
                                    ),
                            })
                          }
                          disabled={disabled}
                          className={FIELD_CLASS}
                        />
                      </div>
                    </>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
