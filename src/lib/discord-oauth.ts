const DISCORD_API = "https://discord.com/api/v10";
const DISCORD_OAUTH_AUTHORIZE = "https://discord.com/api/oauth2/authorize";
const DISCORD_OAUTH_TOKEN = "https://discord.com/api/oauth2/token";

export const OAUTH_STATE_COOKIE = "discord_oauth_state";
export const OAUTH_RETURN_COOKIE = "discord_oauth_return";

const DEFAULT_RETURN_TO = "/";

// Only allow same-site absolute paths so `returnTo` can't be used as an open
// redirect. Rejects protocol-relative (`//evil.com`), schemes, backslashes
// (which some browsers normalise to `/`), and whitespace/control chars.
export function sanitizeReturnTo(value: string | null | undefined): string {
  if (!value || value.length > 512) return DEFAULT_RETURN_TO;
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /\s/.test(value)
  ) {
    return DEFAULT_RETURN_TO;
  }
  return value;
}

export type DiscordOAuthUser = {
  id: string;
  username: string;
  global_name: string | null;
  avatar: string | null;
  banner: string | null;
};

export type DiscordGuildMember = {
  roles: string[];
  nick: string | null;
  avatar: string | null; // per-guild (server) avatar hash, if the user set one
  joined_at: string | null;
  user: DiscordOAuthUser;
};

function avatarExt(hash: string): string {
  return hash.startsWith("a_") ? "gif" : "png";
}

// Resolves a user's global Discord avatar to a CDN URL, falling back to the
// default avatar derived from their snowflake.
export function discordAvatarUrl(id: string, avatar: string | null): string {
  if (avatar) {
    return `https://cdn.discordapp.com/avatars/${id}/${avatar}.${avatarExt(avatar)}?size=256`;
  }
  const index = Number((BigInt(id) >> BigInt(22)) % BigInt(6));
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}

// The server-specific (per-guild) avatar a user set for this Discord server.
export function discordGuildAvatarUrl(
  guildId: string,
  userId: string,
  memberAvatar: string,
): string {
  return `https://cdn.discordapp.com/guilds/${guildId}/users/${userId}/avatars/${memberAvatar}.${avatarExt(memberAvatar)}?size=256`;
}

// The avatar to store for a user: prefer their server photo, then their global
// avatar, then the Discord default.
export function resolveUserAvatar(args: {
  userId: string;
  userAvatar: string | null;
  guildId?: string | null;
  memberAvatar?: string | null;
}): string {
  if (args.guildId && args.memberAvatar) {
    return discordGuildAvatarUrl(args.guildId, args.userId, args.memberAvatar);
  }
  return discordAvatarUrl(args.userId, args.userAvatar);
}

export function discordBannerUrl(
  userId: string,
  banner: string | null,
): string | null {
  if (!banner) return null;
  return `https://cdn.discordapp.com/banners/${userId}/${banner}.${avatarExt(banner)}?size=600`;
}

export function resolveUserBanner(
  userId: string,
  banner: string | null,
): string | null {
  return discordBannerUrl(userId, banner);
}

export async function fetchDiscordUserById(
  botToken: string,
  userId: string,
): Promise<DiscordOAuthUser | null> {
  const response = await fetch(`${DISCORD_API}/users/${userId}`, {
    headers: { Authorization: `Bot ${botToken}` },
    cache: "no-store",
  });

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error("Could not load Discord user profile.");
  }

  return (await response.json()) as DiscordOAuthUser;
}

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

function isLocalhost(host: string) {
  return host.startsWith("localhost") || host.startsWith("127.0.0.1");
}

function normalizeOrigin(value: string | undefined | null): string | null {
  if (!value?.trim()) return null;
  const raw = value.trim();
  try {
    const url = new URL(raw.includes("://") ? raw : `https://${raw}`);
    return `${url.protocol}//${url.host}`.toLowerCase();
  } catch {
    return null;
  }
}

function getConfiguredSiteUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configured) return null;

  const normalized = normalizeOrigin(configured);
  if (
    process.env.NODE_ENV === "production" &&
    normalized === "http://localhost:3000"
  ) {
    return null;
  }

  return configured.replace(/\/$/, "");
}

function getVercelSiteUrl(): string | null {
  for (const value of [
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
  ]) {
    const normalized = normalizeOrigin(value);
    if (normalized) return normalized;
  }
  return null;
}

// Origins we trust to appear in Host / X-Forwarded-Host. Everything else falls
// back to the configured site URL so a spoofed header can't drive the OAuth
// redirect target or the post-login redirect (open-redirect / host-injection).
function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>();
  for (const value of [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.DISCORD_OAUTH_REDIRECT_URI,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
    ...(process.env.NEXT_PUBLIC_SITE_URL_ALIASES?.split(",") ?? []),
  ]) {
    const normalized = normalizeOrigin(value);
    if (normalized) origins.add(normalized);
  }
  return origins;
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
    (isLocalhost(host) ? "http" : "https");

  const origin = `${proto}://${host}`.replace(/\/$/, "");

  // Localhost is always fine in development so local testing needs no config.
  if (process.env.NODE_ENV !== "production" && isLocalhost(host)) {
    return origin;
  }

  const normalized = normalizeOrigin(origin);
  if (normalized && getAllowedOrigins().has(normalized)) {
    return origin;
  }

  return null;
}

export function getSiteUrl(request?: Request) {
  if (request) {
    const origin = getRequestOrigin(request);
    if (origin) return origin;
  }

  const configured = getConfiguredSiteUrl();
  if (configured) return configured;

  const vercelSiteUrl = getVercelSiteUrl();
  if (vercelSiteUrl) return vercelSiteUrl;

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Site URL is not configured for production. Set NEXT_PUBLIC_SITE_URL to your canonical domain (e.g. https://leonidastate.vercel.app).",
    );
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

function cookieAttributes(maxAgeSeconds: number) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

function readCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const [cookieName, ...rest] = part.trim().split("=");
    if (cookieName === name) {
      return decodeURIComponent(rest.join("="));
    }
  }

  return null;
}

export function buildOAuthStateCookie(state: string) {
  return `${OAUTH_STATE_COOKIE}=${encodeURIComponent(state)}${cookieAttributes(600)}`;
}

export function clearOAuthStateCookie() {
  return `${OAUTH_STATE_COOKIE}=${cookieAttributes(0)}`;
}

export function getOAuthStateFromRequest(request: Request) {
  return readCookie(request, OAUTH_STATE_COOKIE);
}

export function buildReturnToCookie(returnTo: string) {
  return `${OAUTH_RETURN_COOKIE}=${encodeURIComponent(returnTo)}${cookieAttributes(600)}`;
}

export function clearReturnToCookie() {
  return `${OAUTH_RETURN_COOKIE}=${cookieAttributes(0)}`;
}

export function getReturnToFromRequest(request: Request) {
  return sanitizeReturnTo(readCookie(request, OAUTH_RETURN_COOKIE));
}

export function redirectWithAuthError(
  request: Request,
  message: string,
  returnTo: string = DEFAULT_RETURN_TO,
) {
  const url = new URL(sanitizeReturnTo(returnTo), getSiteUrl(request));
  url.searchParams.set("auth", "error");
  url.searchParams.set("message", message);
  return url;
}
