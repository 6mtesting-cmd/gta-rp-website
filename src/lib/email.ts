import { Resend } from "resend";
import { siteConfig } from "./site-config";

function getResend() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured.");
  }
  return new Resend(apiKey);
}

function getFromAddress() {
  return process.env.EMAIL_FROM ?? `${siteConfig.name} Staff <onboarding@resend.dev>`;
}

export function getSiteUrl(request?: Request) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");

  if (request) {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    const proto = request.headers.get("x-forwarded-proto") ?? "http";
    if (host) return `${proto}://${host}`;
  }

  return "http://localhost:3000";
}

export async function sendVerificationEmail(
  to: string,
  verifyUrl: string,
  displayName: string,
) {
  const resend = getResend();

  const { error } = await resend.emails.send({
    from: getFromAddress(),
    to,
    subject: `Verify your ${siteConfig.name} staff account`,
    html: `
      <p>Hi ${displayName},</p>
      <p>Thanks for creating a staff account on <strong>${siteConfig.name}</strong>.</p>
      <p>Click the link below to verify your email address. This link expires in 24 hours.</p>
      <p><a href="${verifyUrl}">Verify my email</a></p>
      <p>If you did not create this account, you can ignore this email.</p>
    `,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string,
  displayName: string,
) {
  const resend = getResend();

  const { error } = await resend.emails.send({
    from: getFromAddress(),
    to,
    subject: `Reset your ${siteConfig.name} staff password`,
    html: `
      <p>Hi ${displayName},</p>
      <p>We received a request to reset your staff account password for <strong>${siteConfig.name}</strong>.</p>
      <p>Click the link below to choose a new password. This link expires in 1 hour.</p>
      <p><a href="${resetUrl}">Reset my password</a></p>
      <p>If you did not request this, you can ignore this email. Your password will not change.</p>
    `,
  });

  if (error) {
    throw new Error(error.message);
  }
}
