import { NextResponse } from "next/server";

import {
  clearOAuthStateCookie,
  clearReturnToCookie,
  exchangeDiscordCode,
  fetchDiscordUser,
  fetchGuildMember,
  getDiscordRedirectUri,
  getOAuthStateFromRequest,
  getReturnToFromRequest,
  getSiteUrl,
  redirectWithAuthError,
  resolveUserAvatar,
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

  const returnTo = getReturnToFromRequest(request);
  const clearCookies = [clearOAuthStateCookie(), clearReturnToCookie()];

  const errorRedirect = (message: string) => {
    const response = NextResponse.redirect(
      redirectWithAuthError(request, message, returnTo),
    );
    for (const cookie of clearCookies) {
      response.headers.append("Set-Cookie", cookie);
    }
    return response;
  };

  if (oauthError) {
    return errorRedirect("Discord sign-in was cancelled.");
  }

  if (!code || !state) {
    return errorRedirect("Discord sign-in failed. Try again.");
  }

  const savedState = getOAuthStateFromRequest(request);
  if (!savedState || savedState !== state) {
    return errorRedirect("Invalid sign-in state. Try again.");
  }

  try {
    const redirectUri = getDiscordRedirectUri(request);
    const accessToken = await exchangeDiscordCode(code, redirectUri);
    const discordUser = await fetchDiscordUser(accessToken);

    // Capture the user's guild roles (via the bot) so their account reflects
    // what they have in Discord. Membership is not required to sign in — a
    // non-member simply has no roles. Reviewer access is derived from roles.
    let roles: string[] = [];
    let nick: string | null = null;
    let memberAvatar: string | null = null;
    const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
    const guildId = process.env.DISCORD_GUILD_ID?.trim();
    if (botToken && guildId) {
      const member = await fetchGuildMember(botToken, guildId, discordUser.id);
      if (member) {
        roles = member.roles;
        nick = member.nick;
        memberAvatar = member.avatar;
      }
    }

    const user = await upsertStaffUserFromDiscord({
      id: discordUser.id,
      username: discordUser.username,
      globalName: discordUser.global_name,
      nick,
      roles,
      // Prefer the user's server (per-guild) photo, then their global avatar.
      // Re-resolved on every login so it stays current.
      image: resolveUserAvatar({
        userId: discordUser.id,
        userAvatar: discordUser.avatar,
        guildId,
        memberAvatar,
      }),
    });
    const sessionToken = await createSessionToken(user);

    const response = NextResponse.redirect(new URL(returnTo, getSiteUrl(request)));
    for (const cookie of clearCookies) {
      response.headers.append("Set-Cookie", cookie);
    }
    response.headers.append("Set-Cookie", buildSessionCookie(sessionToken));
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Discord sign-in failed.";
    return errorRedirect(message);
  }
}
