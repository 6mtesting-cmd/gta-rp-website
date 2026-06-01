// Posts/edits messages AS THE BOT (not via an incoming webhook) so the
// application message can carry interactive Accept/Deny buttons — webhooks can
// neither send components nor receive clicks. The website authors the message
// and recolors it on a decision; the separate Discord bot relays button clicks
// back to /api/bot/applications/decision. All calls are best-effort and never
// throw, so request handlers can fire them without affecting their response.

const DISCORD_API = "https://discord.com/api/v10";

// Embed accent per state: purple pending, green accepted, red denied.
export const APPLICATION_COLORS = {
  pending: 0x8b5cf6,
  accepted: 0x22c55e,
  denied: 0xef4444,
} as const;

export type ApplicationMessageStatus = keyof typeof APPLICATION_COLORS;

export type ApplicationQuestionField = {
  id: string;
  text: string;
  order: number;
};

export type ApplicationMessageInput = {
  submissionId: number;
  typeName: string;
  applicantName: string;
  applicantDiscordId: string;
  questions: ApplicationQuestionField[];
  responses: Record<string, string>;
  status: ApplicationMessageStatus;
  reviewerLabel?: string | null;
  decidedAt?: string | null;
};

const TITLE_EMOJI = "📋";
const DECISION_LABEL: Record<ApplicationMessageStatus, string> = {
  pending: "Pending review",
  accepted: "✅ Approved",
  denied: "⛔ Denied",
};

// Discord embed limits we defend against.
const FIELD_NAME_MAX = 256;
const FIELD_VALUE_MAX = 1024;
const MAX_QUESTION_FIELDS = 20;

// Discord message component type/style constants.
const COMPONENT_ACTION_ROW = 1;
const COMPONENT_BUTTON = 2;
const BUTTON_STYLE_SUCCESS = 3; // green
const BUTTON_STYLE_DANGER = 4; // red

// custom_id prefixes the bot matches on for button clicks.
export const ACCEPT_CUSTOM_ID = "app_accept";
export const DENY_CUSTOM_ID = "app_deny";

function botToken(): string | null {
  return process.env.DISCORD_BOT_TOKEN?.trim() || null;
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

// Discord <t:unix:F> timestamp tag (renders in the viewer's locale), or null.
function discordTimestamp(iso: string): string | null {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return null;
  return `<t:${Math.floor(ts / 1000)}:F>`;
}

// Build the rich Discord message (embed + Approve/Deny buttons) for an
// application: the applicant, every question/answer, and—once decided—a
// decision block. Buttons stay visible but are disabled after a decision.
function buildMessageBody(input: ApplicationMessageInput) {
  const fields: { name: string; value: string; inline?: boolean }[] = [];

  fields.push({
    name: "Applicant",
    value: input.applicantDiscordId
      ? `<@${input.applicantDiscordId}> (${input.applicantDiscordId})`
      : input.applicantName || "Unknown",
  });

  // Section divider, then one field per question/answer.
  fields.push({ name: "— Application —", value: "​" });

  const sorted = [...input.questions].sort((a, b) => a.order - b.order);
  const shown = sorted.slice(0, MAX_QUESTION_FIELDS);
  shown.forEach((question, index) => {
    const answer = (input.responses[question.id] ?? "").trim();
    fields.push({
      name: truncate(`${index + 1}) ${question.text}`, FIELD_NAME_MAX),
      value: truncate(answer || "—", FIELD_VALUE_MAX),
    });
  });
  if (sorted.length > shown.length) {
    fields.push({
      name: "​",
      value: `…and ${sorted.length - shown.length} more answer(s) — view on the site.`,
    });
  }

  if (input.status !== "pending") {
    fields.push({ name: "— Decision —", value: "​" });
    fields.push({
      name: "Decision",
      value: DECISION_LABEL[input.status],
      inline: true,
    });
    if (input.reviewerLabel) {
      fields.push({ name: "By", value: input.reviewerLabel, inline: true });
    }
    const when = input.decidedAt ? discordTimestamp(input.decidedAt) : null;
    if (when) fields.push({ name: "At", value: when, inline: true });
  }

  const siteName = process.env.NEXT_PUBLIC_SERVER_NAME?.trim();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");

  const embed = {
    title: `${TITLE_EMOJI} New ${input.typeName}`,
    url: siteUrl ? `${siteUrl}/reviewboard/${input.submissionId}` : undefined,
    color: APPLICATION_COLORS[input.status],
    fields,
    footer: {
      text: `${siteName ? `${siteName} • ` : ""}Applications • #${input.submissionId}`,
    },
    timestamp: new Date().toISOString(),
  };

  // Buttons are always shown; once decided they're disabled (greyed out).
  const decided = input.status !== "pending";
  const components = [
    {
      type: COMPONENT_ACTION_ROW,
      components: [
        {
          type: COMPONENT_BUTTON,
          style: BUTTON_STYLE_SUCCESS,
          label: "Approve",
          custom_id: `${ACCEPT_CUSTOM_ID}:${input.submissionId}`,
          disabled: decided,
        },
        {
          type: COMPONENT_BUTTON,
          style: BUTTON_STYLE_DANGER,
          label: "Deny",
          custom_id: `${DENY_CUSTOM_ID}:${input.submissionId}`,
          disabled: decided,
        },
      ],
    },
  ];

  return { embeds: [embed], components };
}

// Post a new application message to a channel. Returns the message ID, or null
// on any failure (bot not configured, missing perms, Discord error).
export async function postApplicationMessage(
  channelId: string,
  input: ApplicationMessageInput,
): Promise<string | null> {
  const token = botToken();
  if (!token) return null;

  try {
    const response = await fetch(`${DISCORD_API}/channels/${channelId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bot ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildMessageBody(input)),
    });
    if (!response.ok) {
      console.error(
        "postApplicationMessage failed:",
        response.status,
        await response.text().catch(() => ""),
      );
      return null;
    }
    const data = (await response.json()) as { id?: string };
    return data.id ?? null;
  } catch (error) {
    console.error("postApplicationMessage error:", error);
    return null;
  }
}

// Edit an existing application message in place (recolor + drop buttons on a
// decision). Returns whether it succeeded.
export async function editApplicationMessage(
  channelId: string,
  messageId: string,
  input: ApplicationMessageInput,
): Promise<boolean> {
  const token = botToken();
  if (!token) return false;

  try {
    const response = await fetch(
      `${DISCORD_API}/channels/${channelId}/messages/${messageId}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bot ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildMessageBody(input)),
      },
    );
    if (!response.ok) {
      console.error(
        "editApplicationMessage failed:",
        response.status,
        await response.text().catch(() => ""),
      );
      return false;
    }
    return true;
  } catch (error) {
    console.error("editApplicationMessage error:", error);
    return false;
  }
}
