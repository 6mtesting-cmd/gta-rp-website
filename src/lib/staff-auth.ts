import { SignJWT, jwtVerify } from "jose";
import type { StaffUser } from "./staff-users";

export const SESSION_COOKIE = "staff_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24; // 1 day

type SessionPayload = {
  userId: number;
  discordId: string;
  discordUsername: string;
  displayName: string;
};

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET is not configured.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user: StaffUser) {
  return new SignJWT({
    userId: user.id,
    discordId: user.discordId,
    discordUsername: user.discordUsername,
    displayName: user.displayName,
  } satisfies SessionPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSessionSecret());
}

export async function verifySessionToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, getSessionSecret());
    const userId = Number(payload.userId);
    const discordId = String(payload.discordId ?? "");
    const discordUsername = String(payload.discordUsername ?? "");
    const displayName = String(payload.displayName ?? "");

    if (!userId || !discordId || !displayName) return null;

    return { userId, discordId, discordUsername, displayName } satisfies SessionPayload;
  } catch {
    return null;
  }
}

export function getSessionTokenFromRequest(request: Request) {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) {
      return decodeURIComponent(rest.join("="));
    }
  }

  return null;
}

export function buildSessionCookie(token: string) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SECONDS}${secure}`;
}

export function clearSessionCookie() {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}
