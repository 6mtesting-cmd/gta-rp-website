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
  resolveUserBanner,
} from "@/lib/discord-oauth";
import {
  buildSessionCookie,
  createSessionToken,
} from "@/lib/staff-auth";
import {
  getStaffUserByDiscordId,
  upsertStaffUserFromDiscord,
} from "@/lib/staff-users";
import { deriveRoleFromIds } from "@/lib/roles";
import { fireWebhookEvent } from "@/lib/discord-webhook";
import { pruneAutoRosterMembership } from "@/lib/roster-sync";
import { getSiteSettings } from "@/lib/settings-store";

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

    // Capture the user's guild data (via the bot) so their account reflects
    // Discord at login: their highest staff role, server nickname, server join
    // date, and server avatar. Membership isn't required to sign in.
    let roles: string[] = [];
    let nick: string | null = null;
    let memberAvatar: string | null = null;
    let serverJoinDate: string | null = null;
    let checkedGuildMembership = false;
    const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
    const guildId = process.env.DISCORD_GUILD_ID?.trim();
    if (botToken && guildId) {
      checkedGuildMembership = true;
      const member = await fetchGuildMember(botToken, guildId, discordUser.id);
      if (member) {
        roles = member.roles;
        nick = member.nick;
        memberAvatar = member.avatar;
        serverJoinDate = member.joined_at;
      }
    }

    const name =
      nick?.trim() || discordUser.global_name?.trim() || discordUser.username;

    // Detect first-time accounts so we can announce new members once.
    const existing = await getStaffUserByDiscordId(discordUser.id).catch(
      () => null,
    );
    if (!existing) {
      const settings = await getSiteSettings();
      if (!settings.registrationOpen) {
        return errorRedirect("Registration is currently closed.");
      }
    }

    const role = checkedGuildMembership
      ? deriveRoleFromIds(roles)
      : (existing?.role ?? null);
    const syncedServerJoinDate = checkedGuildMembership
      ? serverJoinDate
      : (existing?.serverJoinDate ?? null);

    const user = await upsertStaffUserFromDiscord({
      id: discordUser.id,
      name,
      role,
      serverJoinDate: syncedServerJoinDate,
      // Prefer the user's server (per-guild) photo, then their global avatar.
      // Re-resolved on every login so it stays current.
      image: resolveUserAvatar({
        userId: discordUser.id,
        userAvatar: discordUser.avatar,
        guildId,
        memberAvatar,
      }),
      bannerImage: resolveUserBanner(discordUser.id, discordUser.banner),
    });

    // Only prune when the bot lookup actually gave us authoritative guild state.
    // Missing bot config means "unknown", not "the member has no eligible roles".
    if (checkedGuildMembership) {
      await pruneAutoRosterMembership(discordUser.id, roles);
    }

    const sessionToken = await createSessionToken(user);

    // Fire-and-forget: announce brand-new members. Never throws.
    if (!existing) {
      void fireWebhookEvent("member.joined", {
        title: "New member",
        description: `${name} just created an account.`,
        fields: [{ name: "Discord", value: `<@${user.discordId}>`, inline: true }],
        footer: "Member joined",
      });
    }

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
