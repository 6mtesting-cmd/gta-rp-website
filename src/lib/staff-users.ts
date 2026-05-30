import bcrypt from "bcryptjs";

import { getDb } from "./db";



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

  email_verified: number;

  email_verified_at: string | null;

  created_at: string;

};



function rowToUser(row: StaffUserRow): StaffUser {

  return {

    id: row.id,

    email: row.email,

    displayName: row.display_name,

    emailVerified: row.email_verified === 1,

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



export function getStaffUserByEmail(email: string) {

  const row = getDb()

    .prepare(`SELECT * FROM staff_users WHERE email = ?`)

    .get(normalizeEmail(email)) as StaffUserRow | undefined;



  return row ? rowToUser(row) : null;

}



export function getStaffUserById(id: number) {

  const row = getDb()

    .prepare(`SELECT * FROM staff_users WHERE id = ?`)

    .get(id) as StaffUserRow | undefined;



  return row ? rowToUser(row) : null;

}



export function getStaffUserWithPassword(email: string) {

  return getDb()

    .prepare(`SELECT * FROM staff_users WHERE email = ?`)

    .get(normalizeEmail(email)) as StaffUserRow | undefined;

}



export async function createStaffUser(

  email: string,

  password: string,

  displayName: string,

) {

  const normalizedEmail = normalizeEmail(email);

  const passwordHash = await bcrypt.hash(password, 12);



  try {

    const result = getDb()

      .prepare(

        `INSERT INTO staff_users (email, password_hash, display_name, email_verified)

         VALUES (?, ?, ?, 0)`,

      )

      .run(normalizedEmail, passwordHash, displayName.trim());



    const user = getStaffUserById(Number(result.lastInsertRowid));

    if (!user) throw new Error("Failed to create staff user.");

    return user;

  } catch {

    throw new Error("An account with this email already exists.");

  }

}



export async function verifyStaffPassword(email: string, password: string) {

  const row = getStaffUserWithPassword(email);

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

  getDb()

    .prepare(`UPDATE staff_users SET password_hash = ? WHERE id = ?`)

    .run(passwordHash, userId);

}

