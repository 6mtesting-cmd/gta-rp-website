// Example discord.js v14 handler for the bidirectional applications flow.
//
// Drop this into YOUR Discord bot (not this website). When a reviewer clicks the
// Accept/Deny buttons the website posts on an application message, this relays
// the click to the website, which records the decision and recolors the message
// (purple -> green/red). The website authorizes the click by the reviewer's
// Discord ID, so anyone without the applications.review permission is rejected.
//
// Env (set in your BOT, not the website):
//   DISCORD_BOT_TOKEN       - same bot token the website uses
//   SITE_URL                - e.g. https://your-site.com
//   DISCORD_BOT_API_SECRET  - MUST equal the website's DISCORD_BOT_API_SECRET
//
// The website sends buttons with custom_id "app_accept:<submissionId>" and
// "app_deny:<submissionId>".

import { Client, GatewayIntentBits, Events } from "discord.js";

const SITE_URL = process.env.SITE_URL?.replace(/\/$/, "");
const BOT_SECRET = process.env.DISCORD_BOT_API_SECRET;

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, (c) => {
  console.log(`Applications handler ready as ${c.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isButton()) return;

  const [prefix, submissionIdRaw] = interaction.customId.split(":");
  const action =
    prefix === "app_accept" ? "accepted" : prefix === "app_deny" ? "denied" : null;
  if (!action) return; // not one of ours

  const submissionId = Number(submissionIdRaw);
  if (!Number.isInteger(submissionId)) return;

  await interaction.deferReply({ ephemeral: true });

  try {
    const response = await fetch(`${SITE_URL}/api/bot/applications/decision`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-bot-secret": BOT_SECRET,
      },
      body: JSON.stringify({
        submissionId,
        action,
        reviewerDiscordId: interaction.user.id,
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      await interaction.editReply(
        `❌ ${data.error ?? "Could not record your decision."}`,
      );
      return;
    }

    // The website recolors the original message; just confirm to the reviewer.
    await interaction.editReply(`✅ Application **${action}**.`);
  } catch (error) {
    console.error("applications decision relay failed:", error);
    await interaction.editReply("❌ Something went wrong contacting the site.");
  }
});

client.login(process.env.DISCORD_BOT_TOKEN);
