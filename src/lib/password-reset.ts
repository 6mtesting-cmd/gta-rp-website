import { createHash, randomBytes } from "crypto";
import { getDb } from "./db";
import { getStaffUserById } from "./staff-users";

const TOKEN_TTL_HOURS = 1;

type PasswordResetTokenRow = {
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

export function createPasswordResetToken(userId: number) {
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = createExpiryDate();

  getDb()
    .prepare(`DELETE FROM password_reset_tokens WHERE user_id = ?`)
    .run(userId);

  getDb()
    .prepare(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES (?, ?, ?)`,
    )
    .run(userId, tokenHash, expiresAt);

  return token;
}

function getPasswordResetTokenRow(token: string) {
  const tokenHash = hashToken(token);
  return getDb()
    .prepare(
      `SELECT id, user_id, token_hash, expires_at
       FROM password_reset_tokens
       WHERE token_hash = ?`,
    )
    .get(tokenHash) as PasswordResetTokenRow | undefined;
}

export function validatePasswordResetToken(token: string) {
  const row = getPasswordResetTokenRow(token);
  if (!row) {
    return { ok: false as const, error: "Invalid or expired reset link." };
  }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    getDb()
      .prepare(`DELETE FROM password_reset_tokens WHERE id = ?`)
      .run(row.id);
    return { ok: false as const, error: "This reset link has expired." };
  }

  const user = getStaffUserById(row.user_id);
  if (!user) {
    return { ok: false as const, error: "Account not found." };
  }

  return { ok: true as const, userId: row.user_id, user };
}

export function deletePasswordResetToken(token: string) {
  const row = getPasswordResetTokenRow(token);
  if (!row) return;
  getDb().prepare(`DELETE FROM password_reset_tokens WHERE id = ?`).run(row.id);
}
