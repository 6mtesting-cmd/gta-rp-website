import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";
import { getDraft, upsertDraft } from "@/lib/application-store";
import { enforceRateLimit } from "@/lib/rate-limit";

const TYPE_MAX = 100;

async function requireSession(request: Request) {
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
        { error: "Sign-in is not configured. Set SESSION_SECRET." },
        { status: 503 },
      ),
    };
  }
}

// GET ?type=slug -> the signed-in user's draft for that type (or null).
export async function GET(request: Request) {
  const auth = await requireSession(request);
  if ("error" in auth) return auth.error;

  const type = new URL(request.url).searchParams.get("type");
  if (!type) {
    return NextResponse.json(
      { error: "A type query parameter is required." },
      { status: 400 },
    );
  }

  try {
    const draft = await getDraft(auth.session.userId, type);
    return NextResponse.json({ draft });
  } catch (error) {
    console.error("Failed to load draft:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

// PUT { type, responses } -> upsert the single draft for this user+type.
export async function PUT(request: Request) {
  const auth = await requireSession(request);
  if ("error" in auth) return auth.error;

  // Generous limit: this is hit by autosave, so it only needs to stop a
  // runaway loop or scripted abuse, not normal typing-and-pausing usage.
  const limited = enforceRateLimit(
    `draft-save:${auth.session.userId}`,
    60,
    5 * 60 * 1000,
  );
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const payload = (body ?? {}) as { type?: unknown; responses?: unknown };

  if (typeof payload.type !== "string" || !payload.type.trim()) {
    return NextResponse.json({ error: "A type is required." }, { status: 400 });
  }
  const type = payload.type.trim();
  if (type.length > TYPE_MAX) {
    return NextResponse.json({ error: "Invalid type." }, { status: 400 });
  }

  if (payload.responses === null || typeof payload.responses !== "object") {
    return NextResponse.json(
      { error: "Responses are required." },
      { status: 400 },
    );
  }

  // Keep only string values — drafts mirror the Record<string,string> contract.
  const responses: Record<string, string> = {};
  for (const [key, value] of Object.entries(
    payload.responses as Record<string, unknown>,
  )) {
    if (typeof value === "string") responses[key] = value;
    else if (typeof value === "number" || typeof value === "boolean") {
      responses[key] = String(value);
    }
  }

  try {
    const draft = await upsertDraft(auth.session.userId, type, responses);
    return NextResponse.json({ draft });
  } catch (error) {
    console.error("Failed to save draft:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
