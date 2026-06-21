import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";
import { buildSessionCookie, createSessionToken } from "@/lib/staff-auth";
import { syncUserRolesFromDiscord } from "@/lib/staff-users";
import { deriveFlags, fetchDiscordRoleIdsForUser, getGrantedScopeList } from "@/lib/permissions";

// Re-syncs the signed-in user's Discord roles/avatar/name on demand and
// re-issues their session cookie so the new name is reflected without a
// re-login. The client then re-reads /api/auth/staff for the rest.
export async function POST(request: Request) {
  const session = await getStaffSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const { user, inServer } = await syncUserRolesFromDiscord(session.discordId);
    const token = await createSessionToken(user);
    const discordRoleIds = user.isWebmaster
      ? []
      : await fetchDiscordRoleIdsForUser(user.discordId);
    const scopes = await getGrantedScopeList(
      user.role,
      user.isWebmaster,
      discordRoleIds,
    );
    const permissions = deriveFlags(scopes, user.isWebmaster);

    return NextResponse.json(
      {
        user: {
          userId: user.id,
          discordId: user.discordId,
          name: user.name,
          image: user.image,
          role: user.role,
        },
        permissions,
        inServer,
      },
      { headers: { "Set-Cookie": buildSessionCookie(token) } },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not refresh roles.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
