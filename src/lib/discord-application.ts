import type { StaffApplication } from "./staff-application";
import { scenarioQuestions } from "./scenario-questions";
import { siteConfig } from "./site-config";

export const STAFF_NOTIFY_ROLE_ID =
  process.env.DISCORD_STAFF_NOTIFY_ROLE_ID ?? "1399255611182551221";

export const APPLICATION_CHANNEL_ID =
  process.env.DISCORD_APPLICATION_CHANNEL_ID ?? "1467686586949828780";

export const REVIEWER_ROLE_IDS = (
  process.env.DISCORD_REVIEWER_ROLE_IDS ??
  "1399255537044029470,1468060196394762453,1510239155270062101,1399255611182551221"
)
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

export const BUTTON_PREFIX = "staff_app";

export type ReviewAction = "accept" | "deny" | "review";

export const REVIEW_LABELS: Record<ReviewAction, string> = {
  accept: "Accepted",
  deny: "Denied",
  review: "Under Review",
};

export const REVIEW_COLORS: Record<ReviewAction, number> = {
  accept: 0x22c55e,
  deny: 0xef4444,
  review: 0xeab308,
};

function truncate(text: string, max = 1024) {
  return text.length > max ? `${text.slice(0, max - 3)}...` : text;
}

export function buildApplicationEmbed(application: StaffApplication) {
  const scenarioFields = scenarioQuestions.map((question, index) => ({
    name: `Scenario ${index + 1}`,
    value: truncate(application[question.key]),
  }));

  return {
    title: "New Moderator Application",
    color: 0x8b5cf6,
    fields: [
      {
        name: "Applicant ID",
        value: application.discordId,
        inline: true,
      },
      {
        name: "Discord",
        value: `${application.discordUsername}\n\`${application.discordId}\``,
        inline: true,
      },
      { name: "In-game name", value: application.inGameName, inline: true },
      { name: "Role", value: application.role, inline: true },
      { name: "Age", value: application.age, inline: true },
      { name: "Timezone", value: application.timezone, inline: true },
      { name: "Hours/week", value: application.hoursPerWeek, inline: true },
      { name: "Experience", value: truncate(application.experience) },
      { name: "Why staff?", value: truncate(application.whyStaff) },
      ...scenarioFields,
    ],
    footer: { text: siteConfig.name },
    timestamp: new Date().toISOString(),
  };
}

export function buildReviewButtons(disabled = false) {
  return [
    {
      type: 1,
      components: [
        {
          type: 2,
          style: 3,
          label: "Accept",
          custom_id: `${BUTTON_PREFIX}:accept`,
          disabled,
        },
        {
          type: 2,
          style: 4,
          label: "Deny",
          custom_id: `${BUTTON_PREFIX}:deny`,
          disabled,
        },
        {
          type: 2,
          style: 2,
          label: "Under Review",
          custom_id: `${BUTTON_PREFIX}:review`,
          disabled,
        },
      ],
    },
  ];
}

export function buildApplicationMessage(application: StaffApplication) {
  return {
    content: `<@&${STAFF_NOTIFY_ROLE_ID}> <@${application.discordId}> submitted a moderator application.`,
    embeds: [buildApplicationEmbed(application)],
    components: buildReviewButtons(false),
    allowed_mentions: {
      parse: [] as string[],
      roles: [STAFF_NOTIFY_ROLE_ID],
      users: [application.discordId],
    },
  };
}

export function buildReviewedEmbed(
  application: StaffApplication,
  action: ReviewAction,
  reviewedBy: string,
) {
  const embed = buildApplicationEmbed(application);
  return {
    ...embed,
    title: `Moderator Application — ${REVIEW_LABELS[action]}`,
    color: REVIEW_COLORS[action],
    fields: [
      ...embed.fields,
      { name: "Status", value: REVIEW_LABELS[action], inline: true },
      { name: "Reviewed by", value: reviewedBy, inline: true },
    ],
  };
}

export function getApplicantIdFromEmbed(
  embed: { fields?: { name: string; value: string }[] } | undefined,
): string | null {
  const field = embed?.fields?.find((f) => f.name === "Applicant ID");
  return field?.value?.trim() ?? null;
}

export function getReviewActionFromCustomId(
  customId: string,
): ReviewAction | null {
  if (!customId.startsWith(`${BUTTON_PREFIX}:`)) return null;
  const action = customId.split(":")[1] as ReviewAction;
  return action in REVIEW_LABELS ? action : null;
}

export function applicantDmMessage(action: ReviewAction, serverName: string) {
  switch (action) {
    case "accept":
      return `Your **Moderator** application for **${serverName}** has been **accepted**! A staff member will reach out soon with next steps.`;
    case "deny":
      return `Your **Moderator** application for **${serverName}** was **denied** at this time. Thank you for applying — you may re-apply in the future if things change.`;
    case "review":
      return `Your **Moderator** application for **${serverName}** is now **under review**. We'll contact you on Discord once a decision is made.`;
  }
}
