import { REVIEW_LABELS, type ReviewAction } from "./discord-application";
import {
  getApplication,
  statusFromReviewAction,
  updateApplicationReview,
} from "./applications-store";
import { addGuildMemberRole, sendReviewDecisionDm } from "./discord-api";
import { siteConfig } from "./site-config";

export async function reviewApplication(
  applicationId: number,
  action: ReviewAction,
  reviewedBy: string,
) {
  const stored = await getApplication(applicationId);
  if (!stored) {
    return { ok: false as const, error: "Application not found." };
  }

  if (stored.status !== "pending" && stored.status !== "under_review") {
    return { ok: false as const, error: "This application was already reviewed." };
  }

  // Conditional update — if another reviewer won the race, bail before
  // assigning roles or sending DMs.
  const updated = await updateApplicationReview(
    applicationId,
    statusFromReviewAction(action),
    reviewedBy,
  );
  if (!updated) {
    return { ok: false as const, error: "This application was already reviewed." };
  }

  const botToken = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID;

  let roleAssigned = false;
  let roleError: string | undefined;

  if (action === "accept") {
    const roleId =
      process.env.DISCORD_ACCEPTED_STAFF_ROLE_ID ?? "1399492046091452487";

    if (!botToken || !guildId) {
      roleError = "Discord bot or guild ID is not configured.";
    } else {
      const result = await addGuildMemberRole(
        botToken,
        guildId,
        stored.discordId,
        roleId,
      );

      if (result.ok) {
        roleAssigned = true;
      } else {
        roleError = result.error;
        console.error(
          `Failed to assign role ${roleId} to ${stored.discordId}:`,
          result.error,
        );
      }
    }
  }

  // Best-effort decision DM to the applicant — never fail the review over it.
  if (botToken) {
    try {
      await sendReviewDecisionDm(
        botToken,
        stored.discordId,
        action,
        siteConfig.name,
      );
    } catch (error) {
      console.error("Failed to send review decision DM:", error);
    }
  }

  return {
    ok: true as const,
    status: REVIEW_LABELS[action],
    roleAssigned,
    roleError,
  };
}
