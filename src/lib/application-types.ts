// Shared contract for the generic Applications engine. An application "type" is
// an admin-defined form (JSON questions) with a JSON review-stage workflow.

export type QuestionType =
  | "short_text"
  | "long_text"
  | "number"
  | "select"
  | "checkbox";

export type ApplicationQuestion = {
  id: string;
  text: string;
  type: QuestionType;
  required: boolean;
  order: number;
  hint?: string;
  options?: string[]; // for "select"
  minLength?: number; // for text
  maxLength?: number;
};

// Applicant-visible status.
export type ApplicationStatus =
  | "pending"
  | "under_review"
  | "accepted"
  | "denied";

// Internal review status (reviewer-only). The flow is simply Accept / Deny.
export type ApplicationReviewStatus =
  | "awaiting_review"
  | "accepted"
  | "denied";

export type ApplicationReviewAction = "accepted" | "denied";

export type ApplicationType = {
  id: number;
  slug: string;
  name: string;
  category: string | null;
  description: string | null;
  requirements: string | null;
  questions: ApplicationQuestion[];
  requiredRole: string | null;
  isOpen: boolean;
  sortOrder: number;
  // Discord channel ID the bot posts this type's submissions to (null = off).
  discordChannelId: string | null;
};

export type ApplicationSubmission = {
  id: number;
  userId: number;
  applicationType: string; // slug
  responses: Record<string, string>;
  status: ApplicationStatus;
  reviewStatus: ApplicationReviewStatus;
  currentStage: number;
  denialCount: number;
  lastDeniedAt: string | null;
  cooldownUntil: string | null;
  // Coordinates of the bot-posted Discord message (so it can be edited in place
  // when a decision is made), captured at submit time.
  discordChannelId: string | null;
  discordMessageId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApplicationDraft = {
  id: number;
  userId: number;
  applicationType: string;
  responses: Record<string, string>;
  updatedAt: string;
};

export type ApplicationNote = {
  id: number;
  submissionId: number;
  authorId: number;
  content: string;
  createdAt: string;
};

export type ApplicationReviewHistoryEntry = {
  id: number;
  submissionId: number;
  reviewerId: number;
  stage: number;
  action: ApplicationReviewAction;
  reviewStatus: ApplicationReviewStatus;
  notes: string | null;
  createdAt: string;
};

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  "pending",
  "under_review",
  "accepted",
  "denied",
];
