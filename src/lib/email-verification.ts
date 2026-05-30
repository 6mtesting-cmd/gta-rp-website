import { createHash, randomBytes } from "crypto";
import { getDb } from "./db";
import { getStaffUserByEmail, getStaffUserById } from "./staff-users";

const TOKEN_TTL_HOURS = 24;

type VerificationTokenRow = {
  id: number;
  user_id: number;
  token_hash: string;
  expires_at: string;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function createExpiryDate() {
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + TOKEN_TTL_HOURS);
  return expiresAt.toISOString();
}

export function createEmailVerificationToken(userId: number) {
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = createExpiryDate();

  getDb()
    .prepare(`DELETE FROM email_verification_tokens WHERE user_id = ?`)
    .run(userId);

  getDb()
    .prepare(
      `INSERT INTO email_verification_tokens (user_id, token_hash, expires_at)
       VALUES (?, ?, ?)`,
    )
    .run(userId, tokenHash, expiresAt);

  return token;
}

export function verifyEmailToken(token: string) {
  const tokenHash = hashToken(token);
  const row = getDb()
    .prepare(
      `SELECT id, user_id, token_hash, expires_at
       FROM email_verification_tokens
       WHERE token_hash = ?`,
    )
    .get(tokenHash) as VerificationTokenRow | undefined;

  if (!row) {
    return { ok: false as const, error: "Invalid or expired verification link." };
  }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    getDb()
      .prepare(`DELETE FROM email_verification_tokens WHERE id = ?`)
      .run(row.id);
    return { ok: false as const, error: "This verification link has expired." };
  }

  getDb()
    .prepare(
      `UPDATE staff_users
       SET email_verified = 1, email_verified_at = datetime('now')
       WHERE id = ?`,
    )
    .run(row.user_id);

  getDb()
    .prepare(`DELETE FROM email_verification_tokens WHERE user_id = ?`)
    .run(row.user_id);

  const user = getStaffUserById(row.user_id);
  if (!user) {
    return { ok: false as const, error: "Account not found." };
  }

  return { ok: true as const, user };
}

export function isStaffEmailVerified(email: string) {
  const row = getDb()
    .prepare(`SELECT email_verified FROM staff_users WHERE email = ?`)
    .get(email) as { email_verified: number } | undefined;

  return row?.email_verified === 1;
}

export function getUnverifiedStaffUser(email: string) {
  const user = getStaffUserByEmail(email);
  if (!user || user.emailVerified) return null;
  return user;
}
