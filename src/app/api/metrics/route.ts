import { NextResponse } from "next/server";

import { getViewerContextFromRequest } from "@/lib/permissions";
import { getSupabase } from "@/lib/supabase";

const DAY_MS = 24 * 60 * 60 * 1000;

type UserRow = {
  created_at: string | null;
  last_active: string | null;
  role: string | null;
};

// Format a Date as a UTC YYYY-MM-DD key.
function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function GET(request: Request) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!ctx.isAdmin) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const supabase = getSupabase();

  try {
    const now = Date.now();
    const sevenDaysAgo = new Date(now - 7 * DAY_MS);
    const thirtyDaysAgo = new Date(now - 30 * DAY_MS);

    // Total user count (head-only, no rows transferred).
    const { count: totalUsers, error: totalError } = await supabase
      .from("users")
      .select("id", { count: "exact", head: true });
    if (totalError) throw totalError;

    // Active in the last 7 days.
    const { count: activeLast7d, error: activeError } = await supabase
      .from("users")
      .select("id", { count: "exact", head: true })
      .gte("last_active", sevenDaysAgo.toISOString());
    if (activeError) throw activeError;

    // Pull role + created_at for breakdown and signup trend.
    const { data, error } = await supabase
      .from("users")
      .select("created_at, last_active, role");
    if (error) throw error;

    const rows = (data ?? []) as UserRow[];

    // Count per role.
    const byRole: Record<string, number> = {};
    for (const row of rows) {
      const key = row.role ?? "none";
      byRole[key] = (byRole[key] ?? 0) + 1;
    }

    // Seed the last 30 days (oldest -> newest) at zero so gaps render as bars.
    const signupBuckets = new Map<string, number>();
    for (let i = 29; i >= 0; i -= 1) {
      signupBuckets.set(dayKey(new Date(now - i * DAY_MS)), 0);
    }

    const thirtyStart = thirtyDaysAgo.getTime();
    for (const row of rows) {
      if (!row.created_at) continue;
      const ts = new Date(row.created_at).getTime();
      if (Number.isNaN(ts) || ts < thirtyStart) continue;
      const key = dayKey(new Date(row.created_at));
      if (signupBuckets.has(key)) {
        signupBuckets.set(key, (signupBuckets.get(key) ?? 0) + 1);
      }
    }

    const signupsByDay = Array.from(signupBuckets.entries()).map(
      ([date, count]) => ({ date, count }),
    );

    return NextResponse.json({
      totalUsers: totalUsers ?? 0,
      activeLast7d: activeLast7d ?? 0,
      byRole,
      signupsByDay,
    });
  } catch (error) {
    console.error("GET /api/metrics failed:", error);
    return NextResponse.json(
      { error: "Failed to load metrics." },
      { status: 500 },
    );
  }
}
