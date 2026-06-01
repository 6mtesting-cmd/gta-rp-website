import { randomBytes } from "crypto";
import { NextResponse } from "next/server";

import {
  buildDiscordAuthorizeUrl,
  buildOAuthStateCookie,
  buildReturnToCookie,
  getDiscordRedirectUri,
  sanitizeReturnTo,
} from "@/lib/discord-oauth";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const returnTo = sanitizeReturnTo(searchParams.get("returnTo"));

    const state = randomBytes(32).toString("hex");
    const redirectUri = getDiscordRedirectUri(request);
    const authorizeUrl = buildDiscordAuthorizeUrl(redirectUri, state);

    const response = NextResponse.redirect(authorizeUrl);
    response.headers.append("Set-Cookie", buildOAuthStateCookie(state));
    response.headers.append("Set-Cookie", buildReturnToCookie(returnTo));
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Discord login is not configured.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
