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

export type ReviewAction = "accept" | "deny" | "review";

export const REVIEW_LABELS: Record<ReviewAction, string> = {
  accept: "Accepted",
  deny: "Denied",
  review: "Under Review",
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

// Reviewing happens on the website (/staff/review), so the channel post is a
// read-only notification — no interactive buttons (there is no Discord
// interactions endpoint to handle them). Mentions are restricted to the staff
// role and the applicant so embed/field text can't be abused to ping @everyone.
export function buildApplicationMessage(application: StaffApplication) {
  return {
    content: `<@&${STAFF_NOTIFY_ROLE_ID}> <@${application.discordId}> submitted a moderator application.`,
    embeds: [buildApplicationEmbed(application)],
    allowed_mentions: {
      parse: [] as string[],
      roles: [STAFF_NOTIFY_ROLE_ID],
      users: [application.discordId],
    },
  };
}
