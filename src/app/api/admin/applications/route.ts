import { NextResponse } from "next/server";
import { requireStaffSession } from "@/lib/admin-auth";
import { listApplicationSummaries } from "@/lib/applications-store";

export async function GET(request: Request) {
  const auth = await requireStaffSession(request);
  if (auth.error) return auth.error;

  const applications = await listApplicationSummaries();
  return NextResponse.json({ applications });
}
