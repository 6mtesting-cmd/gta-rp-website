import { NextResponse } from "next/server";
import { getSiteUrl, sendPasswordResetEmail } from "@/lib/email";
import { createPasswordResetToken } from "@/lib/password-reset";
import { getStaffUserByEmail, normalizeEmail } from "@/lib/staff-users";

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const GENERIC_MESSAGE =
  "If an account exists for that email, a password reset link has been sent.";

export async function POST(request: Request) {
  let body: { email?: string };

  try {
    body = (await request.json()) as { email?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const email = body.email?.trim() ?? "";
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json(
      { error: "Password reset is not configured on this server." },
      { status: 503 },
    );
  }

  const user = await getStaffUserByEmail(normalizeEmail(email));
  if (user) {
    try {
      const token = await createPasswordResetToken(user.id);
      const resetUrl = `${getSiteUrl(request)}/staff/reset-password?token=${token}`;

      if (process.env.NODE_ENV === "development") {
        console.log(`Password reset link for ${user.email}: ${resetUrl}`);
      }

      await sendPasswordResetEmail(user.email, resetUrl, user.displayName);
    } catch (error) {
      console.error("Failed to send password reset email:", error);
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Could not send password reset email.",
        },
        { status: 502 },
      );
    }
  }

  return NextResponse.json({
    success: true,
    message: GENERIC_MESSAGE,
  });
}
