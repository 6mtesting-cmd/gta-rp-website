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

export type ApplicationMessageInput = {
  submissionId: number;
  applicantName: string;
  typeName: string;
  status: ApplicationMessageStatus;
  reviewerLabel?: string | null;
  url?: string | null; // deep link to the submission on the website
};

const STATUS_LABEL: Record<ApplicationMessageStatus, string> = {
  pending: "Pending review",
  accepted: "Accepted",
  denied: "Denied",
};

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

// Build the Discord message body (embed + buttons) for an application state.
// Buttons are present only while pending; a decided message drops them.
function buildMessageBody(input: ApplicationMessageInput) {
  const fields = [
    { name: "Applicant", value: input.applicantName || "Unknown", inline: true },
    { name: "Type", value: input.typeName, inline: true },
    { name: "Status", value: STATUS_LABEL[input.status], inline: true },
  ];
  if (input.reviewerLabel) {
    fields.push({ name: "Decided by", value: input.reviewerLabel, inline: false });
  }

  const embed = {
    title: `${input.typeName} — ${STATUS_LABEL[input.status]}`,
    url: input.url ?? undefined,
    color: APPLICATION_COLORS[input.status],
    fields,
    footer: { text: `Submission #${input.submissionId}` },
    timestamp: new Date().toISOString(),
  };

  const components =
    input.status === "pending"
      ? [
          {
            type: COMPONENT_ACTION_ROW,
            components: [
              {
                type: COMPONENT_BUTTON,
                style: BUTTON_STYLE_SUCCESS,
                label: "Accept",
                custom_id: `${ACCEPT_CUSTOM_ID}:${input.submissionId}`,
              },
              {
                type: COMPONENT_BUTTON,
                style: BUTTON_STYLE_DANGER,
                label: "Deny",
                custom_id: `${DENY_CUSTOM_ID}:${input.submissionId}`,
              },
            ],
          },
        ]
      : [];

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
