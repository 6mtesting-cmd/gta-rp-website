const DISCORD_API = "https://discord.com/api/v10";

type DiscordEmbed = {
  title?: string;
  description?: string;
  color?: number;
};

async function openDmChannel(botToken: string, userId: string) {
  const response = await fetch(`${DISCORD_API}/users/@me/channels`, {
    method: "POST",
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ recipient_id: userId }),
  });

  if (!response.ok) {
    console.warn("Could not open DM channel:", await response.text());
    return null;
  }

  return (await response.json()) as { id: string };
}

export async function sendDiscordDm(
  botToken: string,
  userId: string,
  embed: DiscordEmbed,
) {
  const dmChannel = await openDmChannel(botToken, userId);
  if (!dmChannel) return false;

  const response = await fetch(`${DISCORD_API}/channels/${dmChannel.id}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ embeds: [embed] }),
  });

  if (!response.ok) {
    console.warn("Could not send DM:", await response.text());
    return false;
  }

  return true;
}

export async function postChannelMessage(
  botToken: string,
  channelId: string,
  payload: Record<string, unknown>,
): Promise<{ ok: boolean; id: string | null }> {
  const response = await fetch(`${DISCORD_API}/channels/${channelId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    console.warn("Could not post channel message:", await response.text());
    return { ok: false, id: null };
  }

  const data = (await response.json()) as { id?: string };
  return { ok: true, id: data.id ?? null };
}

export async function addGuildMemberRole(
  botToken: string,
  guildId: string,
  userId: string,
  roleId: string,
) {
  const response = await fetch(
    `${DISCORD_API}/guilds/${guildId}/members/${userId}/roles/${roleId}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bot ${botToken}`,
      },
    },
  );

  if (response.ok) {
    return { ok: true as const };
  }

  const errorText = await response.text();
  return {
    ok: false as const,
    error: errorText || `Discord returned ${response.status}`,
  };
}

export async function sendReviewDecisionDm(
  botToken: string,
  userId: string,
  action: "accept" | "deny" | "review",
  serverName: string,
) {
  const labels = {
    accept: "Accepted",
    deny: "Denied",
    review: "Under Review",
  };
  const colors = {
    accept: 0x22c55e,
    deny: 0xef4444,
    review: 0xeab308,
  };
  const messages = {
    accept: `Your **Moderator** application for **${serverName}** has been **accepted**! A staff member will reach out soon with next steps.`,
    deny: `Your **Moderator** application for **${serverName}** was **denied** at this time. Thank you for applying — you may re-apply in the future if things change.`,
    review: `Your **Moderator** application for **${serverName}** is now **under review**. We'll contact you on Discord once a decision is made.`,
  };

  return sendDiscordDm(botToken, userId, {
    title: `Moderator Application — ${labels[action]}`,
    description: messages[action],
    color: colors[action],
  });
}

export async function sendApplicationReceivedDm(
  botToken: string,
  userId: string,
  serverName: string,
) {
  return sendDiscordDm(botToken, userId, {
    title: "Application received",
    description: `Thanks for applying for **Moderator** at **${serverName}**. Our team will review your application and contact you here on Discord.`,
    color: 0x8b5cf6,
  });
}
