import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";
import {
  buildSessionCookie,
  clearSessionCookie,
  createSessionToken,
} from "@/lib/staff-auth";
import {
  getStaffUserById,
  maybeSyncUserRolesFromDiscord,
  syncUserRolesFromDiscord,
  touchLastActive,
} from "@/lib/staff-users";
import {
  fetchDiscordRoleIdsForUser,
  getGrantedScopeList,
  deriveFlags,
} from "@/lib/permissions";

export async function GET(request: Request) {
  try {
    const session = await getStaffSession(request);
    if (!session) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    let user = await getStaffUserById(session.userId);
    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    // Passive activity ping (throttled to once/min) drives the online dot.
    try {
      await touchLastActive(session.userId);
    } catch (error) {
      console.error("Failed to update last_active:", error);
    }

    let synced = false;
    let inServer: boolean | null = null;
    try {
      const forceSync =
        new URL(request.url).searchParams.get("force") === "1";
      const syncResult = forceSync
        ? {
            ...(await syncUserRolesFromDiscord(user.discordId)),
            synced: true,
          }
        : await maybeSyncUserRolesFromDiscord(user);
      user = syncResult.user;
      synced = syncResult.synced;
      inServer = syncResult.inServer;
    } catch (error) {
      console.error("Failed to sync Discord roles:", error);
    }

    const discordRoleIds = user.isWebmaster
      ? []
      : await fetchDiscordRoleIdsForUser(user.discordId);
    const scopes = await getGrantedScopeList(
      user.role,
      user.isWebmaster,
      discordRoleIds,
    );
    const permissions = deriveFlags(scopes, user.isWebmaster);

    const headers: HeadersInit = {};
    if (synced && user.name !== session.name) {
      const token = await createSessionToken(user);
      headers["Set-Cookie"] = buildSessionCookie(token);
    }

    return NextResponse.json(
      {
        user: {
          userId: user.id,
          discordId: user.discordId,
          name: user.name,
          image: user.image,
          role: user.role,
        },
        isReviewer: permissions.isStaff,
        permissions,
        scopes,
        synced,
        inServer,
      },
      { headers },
    );
  } catch {
    return NextResponse.json(
      { error: "Staff login is not configured." },
      { status: 503 },
    );
  }
}

export async function DELETE() {
  return NextResponse.json(
    { success: true },
    { headers: { "Set-Cookie": clearSessionCookie() } },
  );
}
