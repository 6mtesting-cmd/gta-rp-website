import { notFound } from "next/navigation";
import { NextResponse } from "next/server";

// Court pages/APIs are off by default. Set ENABLE_COURT=true in production or
// ENABLE_COURT_DEV=true while developing locally.
export function isCourtDevEnabled(): boolean {
  return (
    process.env.ENABLE_COURT === "true" ||
    process.env.ENABLE_COURT_DEV === "true"
  );
}

export function assertCourtDevPage(): void {
  if (!isCourtDevEnabled()) {
    notFound();
  }
}

export function courtDevApiGuard(): NextResponse | null {
  if (!isCourtDevEnabled()) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  return null;
}
