// Validation for admin-supplied application-type payloads (create + update).
// Shared by the static type-management routes so the question/review-stage
// shape rules live in one place.

import type {
  ApplicationQuestion,
  QuestionType,
  ReviewStage,
  ReviewStageAction,
} from "./application-types";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SLUG_MAX = 100;
const NAME_MAX = 120;
const CATEGORY_MAX = 80;
const TEXT_MAX = 4000;
const QUESTION_TEXT_MAX = 1000;
const QUESTION_ID_MAX = 100;
const MAX_QUESTIONS = 200;
const MAX_STAGES = 20;
const MAX_OPTIONS = 50;
const OPTION_MAX = 200;

const QUESTION_TYPES: QuestionType[] = [
  "short_text",
  "long_text",
  "number",
  "select",
  "checkbox",
];

const STAGE_ACTIONS: ReviewStageAction[] = [
  "review_requirements",
  "final_decision",
];

export type RawTypePayload = Record<string, unknown> | null | undefined;

export type ValidatedTypeValue = {
  slug?: string;
  name?: string;
  category: string | null;
  description: string | null;
  requirements: string | null;
  questions: ApplicationQuestion[];
  requiredRole: string | null;
  reviewStages: ReviewStage[];
  isOpen: boolean;
  sortOrder: number;
};

export type ValidateResult =
  | { ok: true; value: ValidatedTypeValue }
  | { ok: false; error: string };

function trimmedStringOrNull(value: unknown, max: number): { ok: boolean; value: string | null } {
  if (value === undefined || value === null) return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false, value: null };
  const trimmed = value.trim();
  if (trimmed.length > max) return { ok: false, value: null };
  return { ok: true, value: trimmed || null };
}

function validateQuestions(raw: unknown): { ok: true; value: ApplicationQuestion[] } | { ok: false; error: string } {
  if (!Array.isArray(raw)) {
    return { ok: false, error: "Questions must be an array." };
  }
  if (raw.length > MAX_QUESTIONS) {
    return { ok: false, error: `A type may have at most ${MAX_QUESTIONS} questions.` };
  }

  const seen = new Set<string>();
  const questions: ApplicationQuestion[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") {
      return { ok: false, error: "Each question must be an object." };
    }
    const q = item as Record<string, unknown>;

    if (typeof q.id !== "string" || !q.id.trim() || q.id.length > QUESTION_ID_MAX) {
      return { ok: false, error: "Each question needs a non-empty id." };
    }
    const id = q.id.trim();
    if (seen.has(id)) {
      return { ok: false, error: `Duplicate question id "${id}".` };
    }
    seen.add(id);

    if (typeof q.text !== "string" || !q.text.trim() || q.text.length > QUESTION_TEXT_MAX) {
      return { ok: false, error: `Question "${id}" needs text.` };
    }

    if (typeof q.type !== "string" || !QUESTION_TYPES.includes(q.type as QuestionType)) {
      return { ok: false, error: `Question "${id}" has an invalid type.` };
    }
    const type = q.type as QuestionType;

    if (typeof q.required !== "boolean") {
      return { ok: false, error: `Question "${id}" needs a boolean "required".` };
    }

    if (typeof q.order !== "number" || !Number.isFinite(q.order)) {
      return { ok: false, error: `Question "${id}" needs a numeric "order".` };
    }

    const question: ApplicationQuestion = {
      id,
      text: q.text.trim(),
      type,
      required: q.required,
      order: q.order,
    };

    if (q.hint !== undefined) {
      if (typeof q.hint !== "string" || q.hint.length > QUESTION_TEXT_MAX) {
        return { ok: false, error: `Question "${id}" has an invalid hint.` };
      }
      question.hint = q.hint;
    }

    if (type === "select") {
      if (!Array.isArray(q.options) || q.options.length === 0) {
        return { ok: false, error: `Select question "${id}" needs options.` };
      }
      if (q.options.length > MAX_OPTIONS) {
        return { ok: false, error: `Select question "${id}" has too many options.` };
      }
      const options: string[] = [];
      for (const opt of q.options) {
        if (typeof opt !== "string" || !opt.trim() || opt.length > OPTION_MAX) {
          return { ok: false, error: `Select question "${id}" has an invalid option.` };
        }
        options.push(opt);
      }
      question.options = options;
    }

    for (const lengthKey of ["minLength", "maxLength"] as const) {
      if (q[lengthKey] !== undefined) {
        const n = q[lengthKey];
        if (typeof n !== "number" || !Number.isInteger(n) || n < 0) {
          return { ok: false, error: `Question "${id}" has an invalid ${lengthKey}.` };
        }
        question[lengthKey] = n;
      }
    }

    questions.push(question);
  }

  return { ok: true, value: questions };
}

function validateReviewStages(raw: unknown): { ok: true; value: ReviewStage[] } | { ok: false; error: string } {
  if (!Array.isArray(raw)) {
    return { ok: false, error: "Review stages must be an array." };
  }
  if (raw.length > MAX_STAGES) {
    return { ok: false, error: `A type may have at most ${MAX_STAGES} review stages.` };
  }

  const stages: ReviewStage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") {
      return { ok: false, error: "Each review stage must be an object." };
    }
    const s = item as Record<string, unknown>;

    if (typeof s.stage !== "number" || !Number.isInteger(s.stage) || s.stage < 1) {
      return { ok: false, error: "Each review stage needs a positive integer stage." };
    }
    if (typeof s.role !== "string" || !s.role.trim()) {
      return { ok: false, error: "Each review stage needs a role." };
    }
    if (typeof s.action !== "string" || !STAGE_ACTIONS.includes(s.action as ReviewStageAction)) {
      return { ok: false, error: "Each review stage needs a valid action." };
    }

    stages.push({
      stage: s.stage,
      role: s.role.trim(),
      action: s.action as ReviewStageAction,
    });
  }

  return { ok: true, value: stages };
}

// Validates a create/update payload. `requireSlug` (create) forces slug+name;
// for updates only the supplied keys are validated, others default through.
export function validateTypeInput(
  body: RawTypePayload,
  opts: { requireSlug: boolean },
): ValidateResult {
  const payload = (body ?? {}) as Record<string, unknown>;

  const value: ValidatedTypeValue = {
    category: null,
    description: null,
    requirements: null,
    questions: [],
    requiredRole: null,
    reviewStages: [],
    isOpen: true,
    sortOrder: 0,
  };

  // slug
  if (opts.requireSlug || "slug" in payload) {
    if (typeof payload.slug !== "string" || !payload.slug.trim()) {
      return { ok: false, error: "A slug is required." };
    }
    const slug = payload.slug.trim().toLowerCase();
    if (slug.length > SLUG_MAX || !SLUG_RE.test(slug)) {
      return { ok: false, error: "Slug must be lowercase letters, numbers, and dashes." };
    }
    value.slug = slug;
  }

  // name
  if (opts.requireSlug || "name" in payload) {
    if (typeof payload.name !== "string" || !payload.name.trim()) {
      return { ok: false, error: "A name is required." };
    }
    if (payload.name.trim().length > NAME_MAX) {
      return { ok: false, error: `Name must be ${NAME_MAX} characters or fewer.` };
    }
    value.name = payload.name.trim();
  }

  if ("category" in payload) {
    const r = trimmedStringOrNull(payload.category, CATEGORY_MAX);
    if (!r.ok) return { ok: false, error: "Invalid category." };
    value.category = r.value;
  }

  if ("description" in payload) {
    const r = trimmedStringOrNull(payload.description, TEXT_MAX);
    if (!r.ok) return { ok: false, error: "Invalid description." };
    value.description = r.value;
  }

  if ("requirements" in payload) {
    const r = trimmedStringOrNull(payload.requirements, TEXT_MAX);
    if (!r.ok) return { ok: false, error: "Invalid requirements." };
    value.requirements = r.value;
  }

  if ("requiredRole" in payload) {
    const r = trimmedStringOrNull(payload.requiredRole, NAME_MAX);
    if (!r.ok) return { ok: false, error: "Invalid required role." };
    value.requiredRole = r.value;
  }

  if ("questions" in payload) {
    const r = validateQuestions(payload.questions);
    if (!r.ok) return r;
    value.questions = r.value;
  }

  if ("reviewStages" in payload) {
    const r = validateReviewStages(payload.reviewStages);
    if (!r.ok) return r;
    value.reviewStages = r.value;
  }

  if ("isOpen" in payload) {
    if (typeof payload.isOpen !== "boolean") {
      return { ok: false, error: "isOpen must be a boolean." };
    }
    value.isOpen = payload.isOpen;
  }

  if ("sortOrder" in payload) {
    if (typeof payload.sortOrder !== "number" || !Number.isInteger(payload.sortOrder)) {
      return { ok: false, error: "sortOrder must be an integer." };
    }
    value.sortOrder = payload.sortOrder;
  }

  return { ok: true, value };
}
