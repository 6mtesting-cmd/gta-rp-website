import bcrypt from "bcryptjs";

import { getSupabase } from "./supabase";

export type StaffUser = {
  id: number;
  email: string;
  displayName: string;
  emailVerified: boolean;
  createdAt: string;
};

type StaffUserRow = {
  id: number;
  email: string;
  password_hash: string;
  display_name: string;
  email_verified: boolean;
  email_verified_at: string | null;
  created_at: string;
};

function rowToUser(row: StaffUserRow): StaffUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    emailVerified: row.email_verified,
    createdAt: row.created_at,
  };
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isEmailAllowed(email: string) {
  const allowed = process.env.STAFF_ALLOWED_EMAILS?.trim();
  if (!allowed) return true;

  const normalized = normalizeEmail(email);
  return allowed
    .split(",")
    .map((entry) => normalizeEmail(entry))
    .includes(normalized);
}

export async function getStaffUserByEmail(email: string) {
  const { data, error } = await getSupabase()
    .from("staff_users")
    .select("*")
    .eq("email", normalizeEmail(email))
    .maybeSingle();

  if (error) throw error;
  return data ? rowToUser(data as StaffUserRow) : null;
}

export async function getStaffUserById(id: number) {
  const { data, error } = await getSupabase()
    .from("staff_users")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToUser(data as StaffUserRow) : null;
}

export async function getStaffUserWithPassword(email: string) {
  const { data, error } = await getSupabase()
    .from("staff_users")
    .select("*")
    .eq("email", normalizeEmail(email))
    .maybeSingle();

  if (error) throw error;
  return data as StaffUserRow | null;
}

export async function createStaffUser(
  email: string,
  password: string,
  displayName: string,
) {
  const normalizedEmail = normalizeEmail(email);
  const passwordHash = await bcrypt.hash(password, 12);

  const { data, error } = await getSupabase()
    .from("staff_users")
    .insert({
      email: normalizedEmail,
      password_hash: passwordHash,
      display_name: displayName.trim(),
      email_verified: false,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("An account with this email already exists.");
    }
    throw error;
  }

  return rowToUser(data as StaffUserRow);
}

export async function verifyStaffPassword(email: string, password: string) {
  const row = await getStaffUserWithPassword(email);
  if (!row) return null;

  const valid = await bcrypt.compare(password, row.password_hash);
  if (!valid) return null;

  return rowToUser(row);
}

export function formatReviewerLabel(user: StaffUser) {
  return `${user.displayName} (${user.email})`;
}

export async function updateStaffPassword(userId: number, password: string) {
  const passwordHash = await bcrypt.hash(password, 12);

  const { error } = await getSupabase()
    .from("staff_users")
    .update({ password_hash: passwordHash })
    .eq("id", userId);

  if (error) throw error;
}
