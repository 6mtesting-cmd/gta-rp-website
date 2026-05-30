import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";

import {

  buildSessionCookie,

  clearSessionCookie,

  createSessionToken,

} from "@/lib/staff-auth";

import {

  createEmailVerificationToken,

  getUnverifiedStaffUser,

} from "@/lib/email-verification";

import { getSiteUrl, sendVerificationEmail } from "@/lib/email";

import {

  createStaffUser,

  isEmailAllowed,

  normalizeEmail,

  verifyStaffPassword,

} from "@/lib/staff-users";



function isValidEmail(email: string) {

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

}



async function sendStaffVerificationEmail(

  request: Request,

  userId: number,

  email: string,

  displayName: string,

) {

  const token = await createEmailVerificationToken(userId);

  const verifyUrl = `${getSiteUrl(request)}/api/auth/verify-email?token=${token}`;



  if (process.env.NODE_ENV === "development") {

    console.log(`Staff verification link for ${email}: ${verifyUrl}`);

  }



  await sendVerificationEmail(email, verifyUrl, displayName);

}



export async function GET(request: Request) {

  try {

    const session = await getStaffSession(request);

    if (!session) {

      return NextResponse.json({ user: null }, { status: 401 });

    }



    return NextResponse.json({ user: session });

  } catch {

    return NextResponse.json(

      { error: "Staff login is not configured." },

      { status: 503 },

    );

  }

}



export async function POST(request: Request) {

  let body: { email?: string; password?: string; displayName?: string };



  try {

    body = (await request.json()) as {

      email?: string;

      password?: string;

      displayName?: string;

    };

  } catch {

    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

  }



  const email = body.email?.trim() ?? "";

  const password = body.password ?? "";

  const displayName = body.displayName?.trim() ?? "";



  if (!isValidEmail(email)) {

    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });

  }

  if (password.length < 8) {

    return NextResponse.json(

      { error: "Password must be at least 8 characters." },

      { status: 400 },

    );

  }

  if (displayName.length < 2) {

    return NextResponse.json(

      { error: "Display name must be at least 2 characters." },

      { status: 400 },

    );

  }

  if (!isEmailAllowed(email)) {

    return NextResponse.json(

      { error: "This email is not allowed to register." },

      { status: 403 },

    );

  }



  if (!process.env.RESEND_API_KEY) {

    return NextResponse.json(

      { error: "Email verification is not configured on this server." },

      { status: 503 },

    );

  }



  try {

    const user = await createStaffUser(email, password, displayName);

    await sendStaffVerificationEmail(request, user.id, user.email, user.displayName);



    return NextResponse.json({

      success: true,

      message: "Account created. Check your email to verify your address.",

      email: user.email,

    });

  } catch (error) {

    return NextResponse.json(

      {

        error:

          error instanceof Error ? error.message : "Could not create account.",

      },

      { status: 400 },

    );

  }

}



export async function PUT(request: Request) {

  let body: { email?: string; password?: string };



  try {

    body = (await request.json()) as { email?: string; password?: string };

  } catch {

    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

  }



  const email = body.email?.trim() ?? "";

  const password = body.password ?? "";



  if (!email || !password) {

    return NextResponse.json(

      { error: "Email and password are required." },

      { status: 400 },

    );

  }



  const user = await verifyStaffPassword(normalizeEmail(email), password);

  if (!user) {

    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });

  }



  const token = await createSessionToken(user);



  return NextResponse.json(

    {

      user: {

        userId: user.id,

        email: user.email,

        displayName: user.displayName,

      },

    },

    { headers: { "Set-Cookie": buildSessionCookie(token) } },

  );

}



export async function PATCH(request: Request) {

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

      { error: "Email verification is not configured on this server." },

      { status: 503 },

    );

  }



  const user = await getUnverifiedStaffUser(email);

  if (!user) {

    return NextResponse.json({

      success: true,

      message: "If that account exists and is unverified, a new link was sent.",

    });

  }



  try {

    await sendStaffVerificationEmail(request, user.id, user.email, user.displayName);

    return NextResponse.json({

      success: true,

      message: "Verification email sent. Check your inbox.",

    });

  } catch (error) {

    return NextResponse.json(

      {

        error:

          error instanceof Error

            ? error.message

            : "Could not send verification email.",

      },

      { status: 502 },

    );

  }

}



export async function DELETE() {

  return NextResponse.json(

    { success: true },

    { headers: { "Set-Cookie": clearSessionCookie() } },

  );

}

