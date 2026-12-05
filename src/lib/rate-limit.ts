// Best-effort, in-process fixed-window rate limiter.
//
// NOTE: state lives in a single server instance's memory. On serverless/multi-
// instance hosting (e.g. Vercel) each instance has its own counters and cold
// starts reset them, so this only blunts trivial floods. For real abuse
// resistance put a shared store (Vercel KV / Upstash Redis) and/or a CAPTCHA in
// front of public write endpoints. It is intentionally cheap and dependency-free.

import { NextResponse } from "next/server";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || now >= existing.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((existing.resetAt - now) / 1000),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

// Convenience wrapper for route handlers: call with a key scoped to the
// action + actor (e.g. `apply:${userId}` or `avatar:${ip}`), a limit, and a
// window. Returns a ready-made 429 response when the limit is hit, or null
// when the caller should proceed.
export function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): NextResponse | null {
  const result = rateLimit(key, limit, windowMs);
  if (result.allowed) return null;

  return NextResponse.json(
    { error: "Too many requests. Please slow down and try again shortly." },
    {
      status: 429,
      headers: { "Retry-After": String(result.retryAfterSeconds) },
    },
  );
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
