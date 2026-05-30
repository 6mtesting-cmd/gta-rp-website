import { NextResponse } from "next/server";
import { getStaffUserById } from "./staff-users";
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

// Positive-result cache so we don't call Discord on every authed request.
// Revocations propagate within this window instead of waiting for the JWT to
// expire (which previously meant up to 7 days of stale access).
const roleCheckCache = new Map<string, number>();
const ROLE_CHECK_TTL_MS = 60_000;

async function stillHasReviewerRole(discordId: string): Promise<boolean> {
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();

  // No bot configured — can't re-verify, so fall back to the DB-backed check
  // rather than locking every reviewer out.
  if (!botToken || !guildId) return true;

  const cached = roleCheckCache.get(discordId);
  if (cached && cached > Date.now()) return true;

  try {
    const member = await fetchGuildMember(botToken, guildId, discordId);
    if (!member) return false; // left the server
    if (!memberHasReviewerRole(member, REVIEWER_ROLE_IDS)) return false; // role pulled
    roleCheckCache.set(discordId, Date.now() + ROLE_CHECK_TTL_MS);
    return true;
  } catch (error) {
    // Transient Discord failure — fail open so an outage doesn't lock out staff.
    console.error("Reviewer role re-check failed (allowing session):", error);
    return true;
  }
}

export async function getStaffSession(
  request: Request,
): Promise<StaffSession | null> {
  const token = getSessionTokenFromRequest(request);
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await getStaffUserById(payload.userId);
  if (!user || user.discordId !== payload.discordId) return null;

  if (!(await stillHasReviewerRole(user.discordId))) return null;

  return {
    userId: user.id,
    discordId: user.discordId,
    discordUsername: user.discordUsername,
    displayName: user.displayName,
  };
}

export async function requireStaffSession(request: Request) {
  try {
    const session = await getStaffSession(request);
    if (!session) {
      return {
        error: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
      };
    }
    return { session };
  } catch {
    return {
      error: NextResponse.json(
        { error: "Staff login is not configured. Set SESSION_SECRET." },
        { status: 503 },
      ),
    };
  }
}
