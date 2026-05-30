import { NextResponse } from "next/server";
import { verifyEmailToken } from "@/lib/email-verification";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token")?.trim();

  if (!token) {
    return NextResponse.redirect(
      new URL("/staff/review?verify=missing", request.url),
    );
  }

  const result = await verifyEmailToken(token);
  if (!result.ok) {
    const url = new URL("/staff/review", request.url);
    url.searchParams.set("verify", "error");
    url.searchParams.set("message", result.error);
    return NextResponse.redirect(url);
  }

  const url = new URL("/staff/review", request.url);
  url.searchParams.set("verify", "success");
  url.searchParams.set("email", result.user.email);
  return NextResponse.redirect(url);
}
