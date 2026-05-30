import { NextResponse } from "next/server";
import {
  deletePasswordResetToken,
  validatePasswordResetToken,
} from "@/lib/password-reset";
import { updateStaffPassword } from "@/lib/staff-users";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token")?.trim();

  if (!token) {
    return NextResponse.json({ valid: false, error: "Reset link is missing." });
  }

  const result = await validatePasswordResetToken(token);
  if (!result.ok) {
    return NextResponse.json({ valid: false, error: result.error });
  }

  return NextResponse.json({ valid: true });
}

export async function POST(request: Request) {
  let body: { token?: string; password?: string };

  try {
    body = (await request.json()) as { token?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const token = body.token?.trim() ?? "";
  const password = body.password ?? "";

  if (!token) {
    return NextResponse.json({ error: "Reset link is invalid." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters." },
      { status: 400 },
    );
  }

  const result = await validatePasswordResetToken(token);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await updateStaffPassword(result.userId, password);
  await deletePasswordResetToken(token);

  return NextResponse.json({
    success: true,
    message: "Password updated. You can sign in with your new password.",
  });
}
