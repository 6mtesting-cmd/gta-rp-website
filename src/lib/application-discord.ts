// Orchestrates the bot-driven application message: posts a rich "Pending"
// message (applicant + every question/answer) with Approve/Deny buttons when a
// submission is created, and re-renders it green/red with a decision block when
// a decision is made — from either the website or the Discord bot. All
// functions are best-effort and never throw.

import { setSubmissionDiscordMessage } from "./application-store";
import {
  editApplicationMessage,
  postApplicationMessage,
  type ApplicationQuestionField,
} from "./discord-bot";
import type { ApplicationSubmission, ApplicationType } from "./application-types";

type Applicant = { name: string; discordId: string };

function questionFields(type: ApplicationType | null): ApplicationQuestionField[] {
  return (type?.questions ?? []).map((question) => ({
    id: question.id,
    text: question.text,
    order: question.order,
  }));
}

// Post the pending message for a freshly-created submission, then store the
// message coordinates on the submission so a later decision can edit it.
export async function announceApplicationSubmitted(
  submission: ApplicationSubmission,
  type: ApplicationType,
  applicant: Applicant,
): Promise<void> {
  try {
    const channelId = type.discordChannelId?.trim();
    if (!channelId) return;

    const messageId = await postApplicationMessage(channelId, {
      submissionId: submission.id,
      typeName: type.name,
      applicantName: applicant.name,
      applicantDiscordId: applicant.discordId,
      questions: questionFields(type),
      responses: submission.responses,
      status: "pending",
    });
    if (!messageId) return;

    await setSubmissionDiscordMessage(submission.id, channelId, messageId);
  } catch (error) {
    console.error("announceApplicationSubmitted error:", error);
  }
}

// Re-render the stored message with the final decision. No-op if the submission
// has no posted message (the type had no channel at submit time).
export async function reflectApplicationDecision(
  submission: ApplicationSubmission,
  type: ApplicationType | null,
  applicant: Applicant,
  status: "accepted" | "denied",
  reviewerLabel: string | null,
): Promise<void> {
  try {
    const channelId = submission.discordChannelId?.trim();
    const messageId = submission.discordMessageId?.trim();
    if (!channelId || !messageId) return;

    await editApplicationMessage(channelId, messageId, {
      submissionId: submission.id,
      typeName: type?.name ?? submission.applicationType,
      applicantName: applicant.name,
      applicantDiscordId: applicant.discordId,
      questions: questionFields(type),
      responses: submission.responses,
      status,
      reviewerLabel,
      decidedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("reflectApplicationDecision error:", error);
  }
}
