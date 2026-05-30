import { NextResponse } from "next/server";
import { requireReviewer } from "@/lib/admin-auth";
import { listApplicationSummaries } from "@/lib/applications-store";

export async function GET(request: Request) {
  const auth = await requireReviewer(request);
  if (auth.error) return auth.error;

  const applications = await listApplicationSummaries();
  return NextResponse.json({ applications });
}
