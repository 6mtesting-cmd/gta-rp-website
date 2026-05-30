import { NextResponse } from "next/server";

import {
  validateStaffApplication,
  type StaffApplication,
} from "@/lib/staff-application";
import {
  hasOpenApplication,
  saveApplication as storeApplication,
  setApplicationDiscordMessageId,
} from "@/lib/applications-store";
import {
  APPLICATION_CHANNEL_ID,
  buildApplicationMessage,
} from "@/lib/discord-application";
import {
  postChannelMessage,
  sendApplicationReceivedDm,
} from "@/lib/discord-api";
import { siteConfig } from "@/lib/site-config";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { getStaffSession } from "@/lib/admin-auth";

// Public, unauthenticated endpoint — keep abuse controls here.
const RATE_LIMIT = 5; // submissions
const RATE_WINDOW_MS = 60 * 60 * 1000; // per hour, per IP

async function notifyDiscord(application: StaffApplication, applicationId: number) {
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  if (!botToken) return;

  try {
    const result = await postChannelMessage(
      botToken,
      APPLICATION_CHANNEL_ID,
      buildApplicationMessage(application),
    );
    if (result.id) {
      await setApplicationDiscordMessageId(applicationId, result.id);
    }
  } catch (error) {
    console.error("Failed to post application to Discord channel:", error);
  }

  try {
    await sendApplicationReceivedDm(
      botToken,
      application.discordId,
      siteConfig.name,
    );
  } catch (error) {
    console.error("Failed to send application-received DM:", error);
  }
}

export async function POST(request: Request) {
  // Must be signed in with Discord — identity comes from the session, never the
  // client, so an applicant can't submit under someone else's Discord account.
  let session;
  try {
    session = await getStaffSession(request);
  } catch {
    return NextResponse.json(
      { error: "Sign-in is not configured. Set SESSION_SECRET." },
      { status: 503 },
    );
  }
  if (!session) {
    return NextResponse.json(
      { error: "Please sign in with Discord before applying." },
      { status: 401 },
    );
  }

  const limit = rateLimit(`apply:${getClientIp(request)}`, RATE_LIMIT, RATE_WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: Partial<StaffApplication>;
  try {
    body = (await request.json()) as Partial<StaffApplication>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  // Authoritative identity from the verified session, regardless of body.
  body.discordId = session.discordId;
  body.discordUsername = session.discordUsername;

  const validationError = validateStaffApplication(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const application = body as StaffApplication;

  // One open application per Discord ID — blocks duplicate-spam submissions.
  try {
    if (await hasOpenApplication(application.discordId)) {
      return NextResponse.json(
        { error: "You already have an application awaiting review." },
        { status: 409 },
      );
    }
  } catch (error) {
    console.error("Failed to check for existing application:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }

  let applicationId: number;
  try {
    applicationId = await storeApplication(application);
  } catch (error) {
    console.error("Failed to save application:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }

  // Notifications are best-effort: never fail a saved application over Discord.
  await notifyDiscord(application, applicationId);

  return NextResponse.json({ success: true });
}
