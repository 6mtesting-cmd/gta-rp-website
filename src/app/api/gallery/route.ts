import { NextResponse } from "next/server";

import { listGalleryImages } from "@/lib/gallery-store";

export async function GET() {
  try {
    const images = await listGalleryImages();
    return NextResponse.json({ images });
  } catch (error) {
    console.error("GET /api/gallery failed:", error);
    return NextResponse.json(
      { error: "Failed to load gallery." },
      { status: 500 },
    );
  }
}
