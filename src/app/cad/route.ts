import { NextResponse } from "next/server";

import { getCadUrl } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.redirect(getCadUrl(), 307);
}
