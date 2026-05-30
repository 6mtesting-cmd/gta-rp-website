import { createHash, randomBytes } from "crypto";
import { getSupabase } from "./supabase";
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

export async function createPasswordResetToken(userId: number) {
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = createExpiryDate();
  const db = getSupabase();

  const { error: deleteError } = await db
    .from("password_reset_tokens")
    .delete()
    .eq("user_id", userId);

  if (deleteError) throw deleteError;

  const { error: insertError } = await db.from("password_reset_tokens").insert({
    user_id: userId,
    token_hash: tokenHash,
    expires_at: expiresAt,
  });

  if (insertError) throw insertError;

  return token;
}

async function getPasswordResetTokenRow(token: string) {
  const tokenHash = hashToken(token);
  const { data, error } = await getSupabase()
    .from("password_reset_tokens")
    .select("id, user_id, token_hash, expires_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (error) throw error;
  return data as PasswordResetTokenRow | null;
}

export async function validatePasswordResetToken(token: string) {
  const row = await getPasswordResetTokenRow(token);
  if (!row) {
    return { ok: false as const, error: "Invalid or expired reset link." };
  }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    await getSupabase()
      .from("password_reset_tokens")
      .delete()
      .eq("id", row.id);
    return { ok: false as const, error: "This reset link has expired." };
  }

  const user = await getStaffUserById(row.user_id);
  if (!user) {
    return { ok: false as const, error: "Account not found." };
  }

  return { ok: true as const, userId: row.user_id, user };
}

export async function deletePasswordResetToken(token: string) {
  const row = await getPasswordResetTokenRow(token);
  if (!row) return;

  const { error } = await getSupabase()
    .from("password_reset_tokens")
    .delete()
    .eq("id", row.id);

  if (error) throw error;
}
