import { notFound } from "next/navigation";
import { NextResponse } from "next/server";

export function isCourtDevEnabled(): boolean {
  return process.env.NODE_ENV === "development";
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
