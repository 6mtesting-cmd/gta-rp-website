import { randomBytes } from "crypto";
import { NextResponse } from "next/server";

import {
  buildDiscordAuthorizeUrl,
  buildOAuthStateCookie,
  getDiscordRedirectUri,
} from "@/lib/discord-oauth";

export async function GET(request: Request) {
  try {
    const state = randomBytes(32).toString("hex");
    const redirectUri = getDiscordRedirectUri(request);
    const authorizeUrl = buildDiscordAuthorizeUrl(redirectUri, state);

    return NextResponse.redirect(authorizeUrl, {
      headers: { "Set-Cookie": buildOAuthStateCookie(state) },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Discord login is not configured.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
