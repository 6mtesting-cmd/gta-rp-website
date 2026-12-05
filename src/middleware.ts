import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// CSRF defense-in-depth for every /api/* route, on top of the SameSite=Lax
// session cookie.
//
// Modern browsers attach a `Sec-Fetch-Site` header to every request, telling
// the server where it originated relative to the page making it:
// "same-origin", "same-site", "cross-site", or "none" (e.g. a typed URL or
// bookmark). A state-changing request whose header says "cross-site" means
// some other website's page (or a script it loaded) fired this request at
// us — exactly the shape of a CSRF attack — so we reject those outright,
// before the request reaches any route handler or its own auth checks.
//
// We do NOT require the header to be present: older browsers, and non-browser
// clients (curl, server-to-server calls — e.g. the Discord bot posting to
// /api/bot/*), don't send it at all. Those are left to each route's own
// auth (session cookie, or the bot's shared `x-bot-secret`), which this
// middleware doesn't touch. This only ever narrows access, by blocking the
// one unambiguous cross-site signal; it never widens it.
const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function middleware(request: NextRequest) {
  if (!UNSAFE_METHODS.has(request.method)) {
    return NextResponse.next();
  }

  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json(
      { error: "Cross-site request blocked." },
      { status: 403 },
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/api/:path*",
};
