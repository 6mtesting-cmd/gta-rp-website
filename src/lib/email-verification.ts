import { createHash, randomBytes } from "crypto";
import { getSupabase } from "./supabase";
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

export async function createEmailVerificationToken(userId: number) {
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = createExpiryDate();
  const db = getSupabase();

  const { error: deleteError } = await db
    .from("email_verification_tokens")
    .delete()
    .eq("user_id", userId);

  if (deleteError) throw deleteError;

  const { error: insertError } = await db.from("email_verification_tokens").insert({
    user_id: userId,
    token_hash: tokenHash,
    expires_at: expiresAt,
  });

  if (insertError) throw insertError;

  return token;
}

export async function verifyEmailToken(token: string) {
  const tokenHash = hashToken(token);
  const db = getSupabase();

  const { data: row, error } = await db
    .from("email_verification_tokens")
    .select("id, user_id, token_hash, expires_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (error) throw error;

  if (!row) {
    return { ok: false as const, error: "Invalid or expired verification link." };
  }

  const tokenRow = row as VerificationTokenRow;

  if (new Date(tokenRow.expires_at).getTime() < Date.now()) {
    await db.from("email_verification_tokens").delete().eq("id", tokenRow.id);
    return { ok: false as const, error: "This verification link has expired." };
  }

  const { error: updateError } = await db
    .from("staff_users")
    .update({
      email_verified: true,
      email_verified_at: new Date().toISOString(),
    })
    .eq("id", tokenRow.user_id);

  if (updateError) throw updateError;

  const { error: cleanupError } = await db
    .from("email_verification_tokens")
    .delete()
    .eq("user_id", tokenRow.user_id);

  if (cleanupError) throw cleanupError;

  const user = await getStaffUserById(tokenRow.user_id);
  if (!user) {
    return { ok: false as const, error: "Account not found." };
  }

  return { ok: true as const, user };
}

export async function isStaffEmailVerified(email: string) {
  const { data, error } = await getSupabase()
    .from("staff_users")
    .select("email_verified")
    .eq("email", email)
    .maybeSingle();

  if (error) throw error;
  return data?.email_verified === true;
}

export async function getUnverifiedStaffUser(email: string) {
  const user = await getStaffUserByEmail(email);
  if (!user || user.emailVerified) return null;
  return user;
}
