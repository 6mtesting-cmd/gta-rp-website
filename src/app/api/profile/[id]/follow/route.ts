import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";
import { getStaffUserByDiscordId } from "@/lib/staff-users";
import {
  countFollowers,
  followUser,
  unfollowUser,
} from "@/lib/follows-store";
import { enforceRateLimit } from "@/lib/rate-limit";

type RouteContext = { params: Promise<{ id: string }> };

// Resolves and authorizes a follow/unfollow request. `id` is the TARGET user's
// Discord ID.
async function resolve(request: Request, context: RouteContext) {
  let session;
  try {
    session = await getStaffSession(request);
  } catch {
    return {
      error: NextResponse.json(
        { error: "Sign-in is not configured. Set SESSION_SECRET." },
        { status: 503 },
      ),
    };
  }
  if (!session) {
    return {
      error: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }

  const limited = enforceRateLimit(`follow:${session.userId}`, 30, 60_000);
  if (limited) return { error: limited };

  const { id } = await context.params;
  const target = await getStaffUserByDiscordId(id);
  if (!target) {
    return {
      error: NextResponse.json({ error: "User not found." }, { status: 404 }),
    };
  }

  if (target.id === session.userId) {
    return {
      error: NextResponse.json(
        { error: "You can't follow yourself." },
        { status: 400 },
      ),
    };
  }

  return { session, target };
}

export async function POST(request: Request, context: RouteContext) {
  const resolved = await resolve(request, context);
  if (resolved.error) return resolved.error;

  const { session, target } = resolved;
  await followUser(session.userId, target.id);
  const followers = await countFollowers(target.id);

  return NextResponse.json({ success: true, following: true, followers });
}

export async function DELETE(request: Request, context: RouteContext) {
  const resolved = await resolve(request, context);
  if (resolved.error) return resolved.error;

  const { session, target } = resolved;
  await unfollowUser(session.userId, target.id);
  const followers = await countFollowers(target.id);

  return NextResponse.json({ success: true, following: false, followers });
}
