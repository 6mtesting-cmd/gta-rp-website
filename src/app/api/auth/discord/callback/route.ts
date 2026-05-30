import { NextResponse } from "next/server";

import { REVIEWER_ROLE_IDS } from "@/lib/discord-application";
import {
  clearOAuthStateCookie,
  exchangeDiscordCode,
  fetchDiscordUser,
  fetchGuildMember,
  getDiscordRedirectUri,
  getOAuthStateFromRequest,
  getSiteUrl,
  memberHasReviewerRole,
  redirectWithAuthError,
} from "@/lib/discord-oauth";
import {
  buildSessionCookie,
  createSessionToken,
} from "@/lib/staff-auth";
import { upsertStaffUserFromDiscord } from "@/lib/staff-users";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const oauthError = searchParams.get("error");

  const clearStateHeader = { "Set-Cookie": clearOAuthStateCookie() };

  if (oauthError) {
    return NextResponse.redirect(
      redirectWithAuthError(request, "Discord sign-in was cancelled."),
      { headers: clearStateHeader },
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(
      redirectWithAuthError(request, "Discord sign-in failed. Try again."),
      { headers: clearStateHeader },
    );
  }

  const savedState = getOAuthStateFromRequest(request);
  if (!savedState || savedState !== state) {
    return NextResponse.redirect(
      redirectWithAuthError(request, "Invalid sign-in state. Try again."),
      { headers: clearStateHeader },
    );
  }

  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!botToken || !guildId) {
    return NextResponse.redirect(
      redirectWithAuthError(
        request,
        "Discord bot is not configured on this server.",
      ),
      { headers: clearStateHeader },
    );
  }

  try {
    const redirectUri = getDiscordRedirectUri(request);
    const accessToken = await exchangeDiscordCode(code, redirectUri);
    const discordUser = await fetchDiscordUser(accessToken);
    const member = await fetchGuildMember(botToken, guildId, discordUser.id);

    if (!member) {
      return NextResponse.redirect(
        redirectWithAuthError(
          request,
          "You must be in the Discord server to review applications.",
        ),
        { headers: clearStateHeader },
      );
    }

    if (!memberHasReviewerRole(member, REVIEWER_ROLE_IDS)) {
      return NextResponse.redirect(
        redirectWithAuthError(
          request,
          "Your Discord account does not have permission to review applications.",
        ),
        { headers: clearStateHeader },
      );
    }

    const user = await upsertStaffUserFromDiscord({
      id: discordUser.id,
      username: discordUser.username,
      globalName: discordUser.global_name,
      nick: member.nick,
    });
    const sessionToken = await createSessionToken(user);
    const response = NextResponse.redirect(
      new URL("/staff/review", getSiteUrl(request)),
    );
    response.headers.append("Set-Cookie", clearOAuthStateCookie());
    response.headers.append("Set-Cookie", buildSessionCookie(sessionToken));
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Discord sign-in failed.";
    return NextResponse.redirect(redirectWithAuthError(request, message), {
      headers: clearStateHeader,
    });
  }
}
