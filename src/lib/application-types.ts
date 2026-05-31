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

export type ReviewStageAction = "review_requirements" | "final_decision";

export type ReviewStage = {
  stage: number;
  role: string; // StaffRole key required to act on this stage
  action: ReviewStageAction;
};

// Applicant-visible status.
export type ApplicationStatus =
  | "pending"
  | "under_review"
  | "accepted"
  | "denied";

// Internal review workflow status (reviewer-only).
export type ApplicationReviewStatus =
  | "awaiting_review"
  | "requirements_met"
  | "requirements_not_met"
  | "awaiting_decision"
  | "accepted"
  | "denied";

export type ApplicationReviewAction =
  | "requirements_met"
  | "requirements_not_met"
  | "accepted"
  | "denied";

export type ApplicationType = {
  id: number;
  slug: string;
  name: string;
  category: string | null;
  description: string | null;
  requirements: string | null;
  questions: ApplicationQuestion[];
  requiredRole: string | null;
  reviewStages: ReviewStage[];
  isOpen: boolean;
  sortOrder: number;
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
