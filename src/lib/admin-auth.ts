import { NextResponse } from "next/server";
import { getStaffUserById, getStaffUserByDiscordId } from "./staff-users";
import {
  getSessionTokenFromRequest,
  verifySessionToken,
} from "./staff-auth";
import { fetchGuildMember, memberHasReviewerRole } from "./discord-oauth";
import { REVIEWER_ROLE_IDS } from "./discord-application";

export type StaffSession = {
  userId: number;
  discordId: string;
  discordUsername: string;
  displayName: string;
};

// Returns the session for ANY signed-in Discord user (every sign-in creates an
// account). Use requireReviewer to gate privileged review actions.
export async function getStaffSession(
  request: Request,
): Promise<StaffSession | null> {
  const token = getSessionTokenFromRequest(request);
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await getStaffUserById(payload.userId);
  if (!user || user.discordId !== payload.discordId) return null;

  return {
    userId: user.id,
    discordId: user.discordId,
    discordUsername: user.discordUsername,
    displayName: user.displayName,
  };
}

// Short-lived cache (positive AND negative) so we don't hit Discord on every
// authed request, while still picking up role changes within the window.
const reviewerCache = new Map<string, { value: boolean; expiresAt: number }>();
const REVIEWER_CACHE_TTL_MS = 60_000;

async function storedRolesAreReviewer(discordId: string): Promise<boolean> {
  const user = await getStaffUserByDiscordId(discordId);
  if (!user) return false;
  return user.discordRoles.some((roleId) => REVIEWER_ROLE_IDS.includes(roleId));
}

// Whether the user currently has a reviewer role. Prefers a live guild check so
// revocations apply promptly; falls back to the roles captured at sign-in if
// Discord is unreachable. Fails closed (since sign-in is open to everyone, an
// unverifiable user must NOT be granted reviewer access by default).
export async function isReviewer(discordId: string): Promise<boolean> {
  const cached = reviewerCache.get(discordId);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();

  let value: boolean;
  if (!botToken || !guildId) {
    value = await storedRolesAreReviewer(discordId);
  } else {
    try {
      const member = await fetchGuildMember(botToken, guildId, discordId);
      value = member ? memberHasReviewerRole(member, REVIEWER_ROLE_IDS) : false;
    } catch (error) {
      console.error(
        "Reviewer live-check failed, falling back to stored roles:",
        error,
      );
      value = await storedRolesAreReviewer(discordId);
    }
  }

  reviewerCache.set(discordId, {
    value,
    expiresAt: Date.now() + REVIEWER_CACHE_TTL_MS,
  });
  return value;
}

// Gate for reviewer-only endpoints: must be signed in AND hold a reviewer role.
export async function requireReviewer(request: Request) {
  let session: StaffSession | null;
  try {
    session = await getStaffSession(request);
  } catch {
    return {
      error: NextResponse.json(
        { error: "Staff login is not configured. Set SESSION_SECRET." },
        { status: 503 },
      ),
    };
  }

  if (!session) {
    return {
      error: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }

  if (!(await isReviewer(session.discordId))) {
    return {
      error: NextResponse.json(
        { error: "Your Discord account does not have reviewer access." },
        { status: 403 },
      ),
    };
  }

  return { session };
}
