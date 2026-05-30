const DISCORD_API = "https://discord.com/api/v10";
const DISCORD_OAUTH_AUTHORIZE = "https://discord.com/api/oauth2/authorize";
const DISCORD_OAUTH_TOKEN = "https://discord.com/api/oauth2/token";

export const OAUTH_STATE_COOKIE = "discord_oauth_state";

export type DiscordOAuthUser = {
  id: string;
  username: string;
  global_name: string | null;
};

export type DiscordGuildMember = {
  roles: string[];
  nick: string | null;
  user: DiscordOAuthUser;
};

function getDiscordOAuthConfig() {
  const clientId = process.env.DISCORD_CLIENT_ID?.trim();
  const clientSecret = process.env.DISCORD_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    throw new Error(
      "Discord OAuth is not configured. Set DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET.",
    );
  }

  return { clientId, clientSecret };
}

function getRequestOrigin(request: Request) {
  const hostHeader =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!hostHeader) return null;

  const host = hostHeader.split(",")[0]?.trim();
  if (!host) return null;

  const forwardedProto = request.headers.get("x-forwarded-proto");
  const proto =
    forwardedProto?.split(",")[0]?.trim() ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");

  return `${proto}://${host}`.replace(/\/$/, "");
}

export function getSiteUrl(request?: Request) {
  if (request) {
    const origin = getRequestOrigin(request);
    if (origin) return origin;
  }

  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/\/$/, "")}`;
  }

  return "http://localhost:3000";
}

export function getDiscordRedirectUri(request?: Request) {
  if (request) {
    const origin = getRequestOrigin(request);
    if (origin) {
      return `${origin}/api/auth/discord/callback`;
    }
  }

  const configured = process.env.DISCORD_OAUTH_REDIRECT_URI?.trim();
  if (configured) return configured.replace(/\/$/, "");

  return `${getSiteUrl()}/api/auth/discord/callback`;
}

export function buildDiscordAuthorizeUrl(
  redirectUri: string,
  state: string,
) {
  const { clientId } = getDiscordOAuthConfig();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "identify",
    state,
  });

  return `${DISCORD_OAUTH_AUTHORIZE}?${params.toString()}`;
}

export async function exchangeDiscordCode(code: string, redirectUri: string) {
  const { clientId, clientSecret } = getDiscordOAuthConfig();

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
  });

  const response = await fetch(DISCORD_OAUTH_TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!response.ok) {
    const detail = await response.text();
    if (detail.includes("invalid_grant") || detail.includes("redirect_uri")) {
      throw new Error(
        "Discord redirect URI mismatch. Add this exact URL in the Discord Developer Portal under OAuth2 → Redirects.",
      );
    }
    throw new Error("Discord authorization failed.");
  }

  const data = (await response.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error("Discord did not return an access token.");
  }

  return data.access_token;
}

export async function fetchDiscordUser(accessToken: string) {
  const response = await fetch(`${DISCORD_API}/users/@me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error("Could not load your Discord profile.");
  }

  return (await response.json()) as DiscordOAuthUser;
}

export async function fetchGuildMember(
  botToken: string,
  guildId: string,
  userId: string,
) {
  const response = await fetch(
    `${DISCORD_API}/guilds/${guildId}/members/${userId}`,
    {
      headers: { Authorization: `Bot ${botToken}` },
    },
  );

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error("Could not verify your Discord server membership.");
  }

  return (await response.json()) as DiscordGuildMember;
}

export function memberHasReviewerRole(
  member: DiscordGuildMember,
  reviewerRoleIds: string[],
) {
  return member.roles.some((roleId) => reviewerRoleIds.includes(roleId));
}

export function buildOAuthStateCookie(state: string) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${OAUTH_STATE_COOKIE}=${encodeURIComponent(state)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secure}`;
}

export function clearOAuthStateCookie() {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${OAUTH_STATE_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export function getOAuthStateFromRequest(request: Request) {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === OAUTH_STATE_COOKIE) {
      return decodeURIComponent(rest.join("="));
    }
  }

  return null;
}

export function redirectWithAuthError(request: Request, message: string) {
  const url = new URL("/staff/review", getSiteUrl(request));
  url.searchParams.set("auth", "error");
  url.searchParams.set("message", message);
  return url;
}
