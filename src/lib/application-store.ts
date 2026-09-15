// Repository for the generic Applications engine. Talks to Supabase via the
// service-role client (RLS is on; this key bypasses it — gating lives in the
// route handlers). All reads/writes map between the snake_case DB rows and the
// camelCase contract in application-types.ts.

import { getSupabase } from "./supabase";
import type {
  ApplicationType,
  ApplicationQuestion,
  ApplicationSubmission,
  ApplicationStatus,
  ApplicationReviewStatus,
  ApplicationReviewAction,
  ApplicationDraft,
  ApplicationNote,
  ApplicationReviewHistoryEntry,
} from "./application-types";

export { getSupabase };

// Postgres unique-violation SQLSTATE, surfaced by Supabase on constraint hits.
const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

// ---------------------------------------------------------------------------
// Row shapes + mappers
// ---------------------------------------------------------------------------

type ApplicationTypeRow = {
  id: number;
  slug: string;
  name: string;
  category: string | null;
  description: string | null;
  requirements: string | null;
  questions: ApplicationQuestion[] | null;
  required_role: string | null;
  is_open: boolean;
  sort_order: number;
  discord_channel_id: string | null;
};

const TYPE_COLUMNS =
  "id, slug, name, category, description, requirements, questions, required_role, is_open, sort_order, discord_channel_id";

function rowToType(row: ApplicationTypeRow): ApplicationType {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description,
    requirements: row.requirements,
    questions: row.questions ?? [],
    requiredRole: row.required_role,
    isOpen: row.is_open,
    sortOrder: row.sort_order,
    discordChannelId: row.discord_channel_id,
  };
}

type SubmissionRow = {
  id: number;
  user_id: number;
  application_type: string;
  responses: Record<string, string> | null;
  status: ApplicationStatus;
  review_status: ApplicationReviewStatus;
  current_stage: number;
  denial_count: number;
  last_denied_at: string | null;
  cooldown_until: string | null;
  discord_channel_id: string | null;
  discord_message_id: string | null;
  created_at: string;
  updated_at: string;
};

const SUBMISSION_COLUMNS =
  "id, user_id, application_type, responses, status, review_status, current_stage, denial_count, last_denied_at, cooldown_until, discord_channel_id, discord_message_id, created_at, updated_at";

function rowToSubmission(row: SubmissionRow): ApplicationSubmission {
  return {
    id: row.id,
    userId: row.user_id,
    applicationType: row.application_type,
    responses: row.responses ?? {},
    status: row.status,
    reviewStatus: row.review_status,
    currentStage: row.current_stage,
    denialCount: row.denial_count,
    lastDeniedAt: row.last_denied_at,
    cooldownUntil: row.cooldown_until,
    discordChannelId: row.discord_channel_id,
    discordMessageId: row.discord_message_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

type DraftRow = {
  id: number;
  user_id: number;
  application_type: string;
  responses: Record<string, string> | null;
  updated_at: string;
};

const DRAFT_COLUMNS = "id, user_id, application_type, responses, updated_at";

function rowToDraft(row: DraftRow): ApplicationDraft {
  return {
    id: row.id,
    userId: row.user_id,
    applicationType: row.application_type,
    responses: row.responses ?? {},
    updatedAt: row.updated_at,
  };
}

type NoteRow = {
  id: number;
  submission_id: number;
  author_id: number;
  content: string;
  created_at: string;
};

const NOTE_COLUMNS = "id, submission_id, author_id, content, created_at";

function rowToNote(row: NoteRow): ApplicationNote {
  return {
    id: row.id,
    submissionId: row.submission_id,
    authorId: row.author_id,
    content: row.content,
    createdAt: row.created_at,
  };
}

type ReviewHistoryRow = {
  id: number;
  submission_id: number;
  reviewer_id: number;
  stage: number;
  action: ApplicationReviewAction;
  review_status: ApplicationReviewStatus;
  notes: string | null;
  created_at: string;
};

const HISTORY_COLUMNS =
  "id, submission_id, reviewer_id, stage, action, review_status, notes, created_at";

function rowToHistory(row: ReviewHistoryRow): ApplicationReviewHistoryEntry {
  return {
    id: row.id,
    submissionId: row.submission_id,
    reviewerId: row.reviewer_id,
    stage: row.stage,
    action: row.action,
    reviewStatus: row.review_status,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

// ---------------------------------------------------------------------------
// Application types (admin-managed forms)
// ---------------------------------------------------------------------------

export async function listOpenTypes(): Promise<ApplicationType[]> {
  const { data, error } = await getSupabase()
    .from("application_types")
    .select(TYPE_COLUMNS)
    .eq("is_open", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw error;
  return ((data ?? []) as ApplicationTypeRow[]).map(rowToType);
}

export async function listAllTypes(): Promise<ApplicationType[]> {
  const { data, error } = await getSupabase()
    .from("application_types")
    .select(TYPE_COLUMNS)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw error;
  return ((data ?? []) as ApplicationTypeRow[]).map(rowToType);
}

export async function getType(slug: string): Promise<ApplicationType | null> {
  const { data, error } = await getSupabase()
    .from("application_types")
    .select(TYPE_COLUMNS)
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToType(data as ApplicationTypeRow) : null;
}

export type ApplicationTypeInput = {
  slug: string;
  name: string;
  category?: string | null;
  description?: string | null;
  requirements?: string | null;
  questions?: ApplicationQuestion[];
  requiredRole?: string | null;
  isOpen?: boolean;
  sortOrder?: number;
  discordChannelId?: string | null;
};

export async function createType(
  input: ApplicationTypeInput,
): Promise<{ ok: true; type: ApplicationType } | { ok: false; reason: "duplicate" }> {
  const { data, error } = await getSupabase()
    .from("application_types")
    .insert({
      slug: input.slug,
      name: input.name,
      category: input.category ?? null,
      description: input.description ?? null,
      requirements: input.requirements ?? null,
      questions: input.questions ?? [],
      required_role: input.requiredRole ?? null,
      is_open: input.isOpen ?? true,
      sort_order: input.sortOrder ?? 0,
      discord_channel_id: input.discordChannelId ?? null,
    })
    .select(TYPE_COLUMNS)
    .single();

  if (error) {
    if (error.code === UNIQUE_VIOLATION) return { ok: false, reason: "duplicate" };
    throw error;
  }

  return { ok: true, type: rowToType(data as ApplicationTypeRow) };
}

export type ApplicationTypePatch = {
  name?: string;
  category?: string | null;
  description?: string | null;
  requirements?: string | null;
  questions?: ApplicationQuestion[];
  requiredRole?: string | null;
  isOpen?: boolean;
  sortOrder?: number;
  discordChannelId?: string | null;
};

export async function updateType(
  slug: string,
  patch: ApplicationTypePatch,
): Promise<ApplicationType | null> {
  const update: Record<string, unknown> = {};

  if (patch.name !== undefined) update.name = patch.name;
  if (patch.category !== undefined) update.category = patch.category;
  if (patch.description !== undefined) update.description = patch.description;
  if (patch.requirements !== undefined) update.requirements = patch.requirements;
  if (patch.questions !== undefined) update.questions = patch.questions;
  if (patch.requiredRole !== undefined) update.required_role = patch.requiredRole;
  if (patch.isOpen !== undefined) update.is_open = patch.isOpen;
  if (patch.sortOrder !== undefined) update.sort_order = patch.sortOrder;
  if (patch.discordChannelId !== undefined) {
    update.discord_channel_id = patch.discordChannelId;
  }
  update.updated_at = new Date().toISOString();

  const { data, error } = await getSupabase()
    .from("application_types")
    .update(update)
    .eq("slug", slug)
    .select(TYPE_COLUMNS)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToType(data as ApplicationTypeRow) : null;
}

export async function deleteType(slug: string): Promise<void> {
  const { error } = await getSupabase()
    .from("application_types")
    .delete()
    .eq("slug", slug);

  if (error) throw error;
}

export type ApplicationTypeUsage = {
  submissionCount: number;
  draftCount: number;
};

export async function getTypeUsage(
  slug: string,
): Promise<ApplicationTypeUsage> {
  const supabase = getSupabase();
  const [submissions, drafts] = await Promise.all([
    supabase
      .from("application_submissions")
      .select("id", { count: "exact", head: true })
      .eq("application_type", slug),
    supabase
      .from("application_drafts")
      .select("id", { count: "exact", head: true })
      .eq("application_type", slug),
  ]);

  if (submissions.error) throw submissions.error;
  if (drafts.error) throw drafts.error;

  return {
    submissionCount: submissions.count ?? 0,
    draftCount: drafts.count ?? 0,
  };
}

export function isApplicationTypeInUseError(error: unknown): boolean {
  return (
    Boolean(error) &&
    typeof error === "object" &&
    (error as { code?: string }).code === FOREIGN_KEY_VIOLATION
  );
}

// ---------------------------------------------------------------------------
// Drafts (one per user+type, autosaved work in progress)
// ---------------------------------------------------------------------------

export async function getDraft(
  userId: number,
  type: string,
): Promise<ApplicationDraft | null> {
  const { data, error } = await getSupabase()
    .from("application_drafts")
    .select(DRAFT_COLUMNS)
    .eq("user_id", userId)
    .eq("application_type", type)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToDraft(data as DraftRow) : null;
}

// Insert-or-update the single draft for this user+type (UNIQUE(user_id,type)).
export async function upsertDraft(
  userId: number,
  type: string,
  responses: Record<string, string>,
): Promise<ApplicationDraft> {
  const { data, error } = await getSupabase()
    .from("application_drafts")
    .upsert(
      {
        user_id: userId,
        application_type: type,
        responses,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,application_type" },
    )
    .select(DRAFT_COLUMNS)
    .single();

  if (error) throw error;
  return rowToDraft(data as DraftRow);
}

// Alias kept for callers that think in terms of "create".
export const createDraft = upsertDraft;

export async function deleteDraft(userId: number, type: string): Promise<void> {
  const { error } = await getSupabase()
    .from("application_drafts")
    .delete()
    .eq("user_id", userId)
    .eq("application_type", type);

  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Submissions
// ---------------------------------------------------------------------------

// A submission counts as "open" while it's still in the pipeline.
const OPEN_STATUSES: ApplicationStatus[] = ["pending", "under_review"];

export type CreateSubmissionResult =
  | { ok: true; submission: ApplicationSubmission }
  | { ok: false; reason: "duplicate" | "cooldown"; cooldownUntil?: string };

// Inserts a new submission for user+type after guarding against duplicates and
// active cooldowns. Starts at stage 1, pending / awaiting_review.
export async function createSubmission(
  userId: number,
  type: string,
  responses: Record<string, string>,
): Promise<CreateSubmissionResult> {
  const supabase = getSupabase();

  // Block if an open submission already exists for this user+type.
  const { data: openRows, error: openError } = await supabase
    .from("application_submissions")
    .select("id")
    .eq("user_id", userId)
    .eq("application_type", type)
    .in("status", OPEN_STATUSES)
    .limit(1);

  if (openError) throw openError;
  if ((openRows?.length ?? 0) > 0) return { ok: false, reason: "duplicate" };

  // Respect a still-active cooldown from a prior denial. Check the most recent
  // submission for this user+type for a future cooldown_until.
  const { data: recentRows, error: recentError } = await supabase
    .from("application_submissions")
    .select("cooldown_until")
    .eq("user_id", userId)
    .eq("application_type", type)
    .not("cooldown_until", "is", null)
    .order("cooldown_until", { ascending: false })
    .limit(1);

  if (recentError) throw recentError;

  const cooldownUntil = (recentRows?.[0] as { cooldown_until: string } | undefined)
    ?.cooldown_until;
  if (cooldownUntil && new Date(cooldownUntil).getTime() > Date.now()) {
    return { ok: false, reason: "cooldown", cooldownUntil };
  }

  const { data, error } = await supabase
    .from("application_submissions")
    .insert({
      user_id: userId,
      application_type: type,
      responses,
      status: "pending",
      review_status: "awaiting_review",
      current_stage: 1,
    })
    .select(SUBMISSION_COLUMNS)
    .single();

  if (error) {
    if (error.code === UNIQUE_VIOLATION) return { ok: false, reason: "duplicate" };
    throw error;
  }

  return { ok: true, submission: rowToSubmission(data as SubmissionRow) };
}

// Record where this submission's bot message lives, so a later decision (from
// the website or the bot) can edit it in place.
export async function setSubmissionDiscordMessage(
  submissionId: number,
  channelId: string,
  messageId: string,
): Promise<void> {
  const { error } = await getSupabase()
    .from("application_submissions")
    .update({
      discord_channel_id: channelId,
      discord_message_id: messageId,
    })
    .eq("id", submissionId);

  if (error) throw error;
}

export async function listMySubmissions(
  userId: number,
): Promise<ApplicationSubmission[]> {
  const { data, error } = await getSupabase()
    .from("application_submissions")
    .select(SUBMISSION_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return ((data ?? []) as SubmissionRow[]).map(rowToSubmission);
}

export async function getSubmission(
  id: number,
): Promise<ApplicationSubmission | null> {
  const { data, error } = await getSupabase()
    .from("application_submissions")
    .select(SUBMISSION_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToSubmission(data as SubmissionRow) : null;
}

export type ReviewFilters = {
  status?: ApplicationStatus;
  type?: string; // slug
};

// Reviewer-facing list. Filters are optional and applied as exact matches.
export async function listSubmissionsForReview(
  filters: ReviewFilters = {},
): Promise<ApplicationSubmission[]> {
  let query = getSupabase()
    .from("application_submissions")
    .select(SUBMISSION_COLUMNS);

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.type) query = query.eq("application_type", filters.type);

  const { data, error } = await query.order("created_at", { ascending: false });

  if (error) throw error;
  return ((data ?? []) as SubmissionRow[]).map(rowToSubmission);
}

export type SubmissionStats = {
  pending: number; // pending or under_review (awaiting a decision)
  accepted: number;
  denied: number;
  total: number;
};

// Aggregate submission counts for the review dashboard.
export async function getSubmissionStats(): Promise<SubmissionStats> {
  const { data, error } = await getSupabase()
    .from("application_submissions")
    .select("status");

  if (error) throw error;

  const rows = (data ?? []) as { status: ApplicationStatus }[];
  const stats: SubmissionStats = {
    pending: 0,
    accepted: 0,
    denied: 0,
    total: rows.length,
  };
  for (const row of rows) {
    if (row.status === "accepted") stats.accepted += 1;
    else if (row.status === "denied") stats.denied += 1;
    else stats.pending += 1;
  }
  return stats;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

// Server-side validation of a response set against a type's questions. Returns
// the first error string, or null when everything passes. The contract stores
// responses as Record<string,string>, so number/checkbox values arrive as
// strings ("42", "true").
export function validateResponses(
  type: ApplicationType,
  responses: Record<string, string>,
): string | null {
  for (const question of type.questions) {
    const raw = responses[question.id];
    const value = typeof raw === "string" ? raw.trim() : "";

    // Required-ness. A checkbox is "required" => must be affirmatively checked.
    if (question.type === "checkbox") {
      const checked = value === "true" || value === "on" || value === "1";
      if (question.required && !checked) {
        return `"${question.text}" must be checked.`;
      }
      continue;
    }

    if (!value) {
      if (question.required) return `"${question.text}" is required.`;
      // Optional + empty: nothing else to validate.
      continue;
    }

    switch (question.type) {
      case "short_text":
      case "long_text": {
        if (question.minLength !== undefined && value.length < question.minLength) {
          return `"${question.text}" must be at least ${question.minLength} characters.`;
        }
        if (question.maxLength !== undefined && value.length > question.maxLength) {
          return `"${question.text}" must be ${question.maxLength} characters or fewer.`;
        }
        break;
      }
      case "number": {
        if (!/^-?\d+(\.\d+)?$/.test(value)) {
          return `"${question.text}" must be a number.`;
        }
        break;
      }
      case "select": {
        const options = question.options ?? [];
        if (!options.includes(value)) {
          return `"${question.text}" has an invalid selection.`;
        }
        break;
      }
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

export async function addNote(
  submissionId: number,
  authorId: number,
  content: string,
): Promise<ApplicationNote> {
  const { data, error } = await getSupabase()
    .from("application_notes")
    .insert({
      submission_id: submissionId,
      author_id: authorId,
      content,
    })
    .select(NOTE_COLUMNS)
    .single();

  if (error) throw error;
  return rowToNote(data as NoteRow);
}

export async function listNotes(submissionId: number): Promise<ApplicationNote[]> {
  const { data, error } = await getSupabase()
    .from("application_notes")
    .select(NOTE_COLUMNS)
    .eq("submission_id", submissionId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return ((data ?? []) as NoteRow[]).map(rowToNote);
}

// ---------------------------------------------------------------------------
// Review history
// ---------------------------------------------------------------------------

export async function addReviewHistory(entry: {
  submissionId: number;
  reviewerId: number;
  stage: number;
  action: ApplicationReviewAction;
  reviewStatus: ApplicationReviewStatus;
  notes?: string | null;
}): Promise<ApplicationReviewHistoryEntry> {
  const { data, error } = await getSupabase()
    .from("application_review_history")
    .insert({
      submission_id: entry.submissionId,
      reviewer_id: entry.reviewerId,
      stage: entry.stage,
      action: entry.action,
      review_status: entry.reviewStatus,
      notes: entry.notes ?? null,
    })
    .select(HISTORY_COLUMNS)
    .single();

  if (error) throw error;
  return rowToHistory(data as ReviewHistoryRow);
}

export async function listHistory(
  submissionId: number,
): Promise<ApplicationReviewHistoryEntry[]> {
  const { data, error } = await getSupabase()
    .from("application_review_history")
    .select(HISTORY_COLUMNS)
    .eq("submission_id", submissionId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return ((data ?? []) as ReviewHistoryRow[]).map(rowToHistory);
}

// ---------------------------------------------------------------------------
// Review workflow
// ---------------------------------------------------------------------------

// Default cooldown applied after a denial before the user may re-apply.
const DENIAL_COOLDOWN_DAYS = 14;

export type ApplyReviewResult =
  | { ok: true; submission: ApplicationSubmission }
  | { ok: false; reason: "not_found" | "already_decided" | "invalid_action" };

// Records a final decision on a submission.
//
//  - "accepted" -> status accepted, review_status accepted
//  - "denied"   -> status denied, review_status denied, bump denial_count +
//                  last_denied_at, set cooldown
//
// Every action is recorded in application_review_history. Submissions that are
// already accepted/denied are locked.
export async function applyReviewAction(
  submissionId: number,
  reviewerId: number,
  action: ApplicationReviewAction,
  notes?: string | null,
): Promise<ApplyReviewResult> {
  const supabase = getSupabase();

  const submission = await getSubmission(submissionId);
  if (!submission) return { ok: false, reason: "not_found" };

  // Final states are terminal — no further review actions allowed.
  if (submission.status === "accepted" || submission.status === "denied") {
    return { ok: false, reason: "already_decided" };
  }

  const nowIso = new Date().toISOString();

  // Build the patch + the resulting review_status for the history row.
  const update: Record<string, unknown> = { updated_at: nowIso };
  let reviewStatus: ApplicationReviewStatus;

  switch (action) {
    case "accepted": {
      reviewStatus = "accepted";
      update.review_status = reviewStatus;
      update.status = "accepted";
      break;
    }
    case "denied": {
      reviewStatus = "denied";
      update.review_status = reviewStatus;
      update.status = "denied";
      update.denial_count = submission.denialCount + 1;
      update.last_denied_at = nowIso;
      update.cooldown_until = new Date(
        Date.now() + DENIAL_COOLDOWN_DAYS * 24 * 60 * 60 * 1000,
      ).toISOString();
      break;
    }
    default:
      return { ok: false, reason: "invalid_action" };
  }

  // Atomic guard against a double-review race: only update rows still open, so
  // two concurrent final decisions can't both win.
  const { data, error } = await supabase
    .from("application_submissions")
    .update(update)
    .eq("id", submissionId)
    .in("status", OPEN_STATUSES)
    .select(SUBMISSION_COLUMNS)
    .maybeSingle();

  if (error) throw error;
  if (!data) return { ok: false, reason: "already_decided" };

  const updated = rowToSubmission(data as SubmissionRow);

  // Record the action in the audit trail (best-effort: the decision already
  // landed, so surface a thrown error but don't roll the decision back).
  await addReviewHistory({
    submissionId,
    reviewerId,
    stage: submission.currentStage,
    action,
    reviewStatus,
    notes: notes ?? null,
  });

  return { ok: true, submission: updated };
}
