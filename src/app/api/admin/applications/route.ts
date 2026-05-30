import { NextResponse } from "next/server";
import { requireStaffSession } from "@/lib/admin-auth";
import { listApplications } from "@/lib/applications-store";

export async function GET(request: Request) {
  const auth = await requireStaffSession(request);
  if (auth.error) return auth.error;

  const applications = await listApplications();
  return NextResponse.json({ applications });
}
