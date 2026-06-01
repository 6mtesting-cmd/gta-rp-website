// Orchestrates the bot-driven application message: posts a purple "Pending"
// message with Accept/Deny buttons when a submission is created, and recolors
// it green/red (dropping the buttons) when a decision is made — from either the
// website or the Discord bot. All functions are best-effort and never throw.

import { setSubmissionDiscordMessage } from "./application-store";
import {
  editApplicationMessage,
  postApplicationMessage,
} from "./discord-bot";
import type { ApplicationSubmission, ApplicationType } from "./application-types";

// Post the pending message for a freshly-created submission, then store the
// message coordinates on the submission so a later decision can edit it.
export async function announceApplicationSubmitted(
  submission: ApplicationSubmission,
  type: ApplicationType,
  applicantName: string,
): Promise<void> {
  try {
    const channelId = type.discordChannelId?.trim();
    if (!channelId) return;

    const messageId = await postApplicationMessage(channelId, {
      submissionId: submission.id,
      applicantName,
      typeName: type.name,
      status: "pending",
    });
    if (!messageId) return;

    await setSubmissionDiscordMessage(submission.id, channelId, messageId);
  } catch (error) {
    console.error("announceApplicationSubmitted error:", error);
  }
}

// Recolor the stored message to reflect a final decision. No-op if the
// submission has no posted message (the type had no channel at submit time).
export async function reflectApplicationDecision(
  submission: ApplicationSubmission,
  status: "accepted" | "denied",
  applicantName: string,
  typeName: string,
  reviewerLabel: string | null,
): Promise<void> {
  try {
    const channelId = submission.discordChannelId?.trim();
    const messageId = submission.discordMessageId?.trim();
    if (!channelId || !messageId) return;

    await editApplicationMessage(channelId, messageId, {
      submissionId: submission.id,
      applicantName,
      typeName,
      status,
      reviewerLabel,
    });
  } catch (error) {
    console.error("reflectApplicationDecision error:", error);
  }
}
