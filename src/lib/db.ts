import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "applications.db");

let db: Database.Database | null = null;

export function getDb() {
  if (db) return db;

  fs.mkdirSync(DATA_DIR, { recursive: true });
  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      discord_username TEXT NOT NULL,
      discord_id TEXT NOT NULL,
      in_game_name TEXT NOT NULL,
      age TEXT NOT NULL,
      timezone TEXT NOT NULL,
      hours_per_week TEXT NOT NULL,
      role TEXT NOT NULL,
      experience TEXT NOT NULL,
      why_staff TEXT NOT NULL,
      scenarios_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      discord_message_id TEXT,
      reviewed_by TEXT,
      reviewed_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS staff_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      email_verified INTEGER NOT NULL DEFAULT 0,
      email_verified_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  migrateStaffUsersTable(db);
  migrateEmailVerificationTokensTable(db);
  migratePasswordResetTokensTable(db);

  return db;
}

function migrateStaffUsersTable(database: Database.Database) {
  const columns = database
    .prepare(`PRAGMA table_info(staff_users)`)
    .all() as { name: string }[];

  const columnNames = new Set(columns.map((column) => column.name));

  if (!columnNames.has("email_verified")) {
    database.exec(`
      ALTER TABLE staff_users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0;
    `);
    database.exec(`
      UPDATE staff_users SET email_verified = 1 WHERE email_verified = 0;
    `);
  }

  if (!columnNames.has("email_verified_at")) {
    database.exec(`
      ALTER TABLE staff_users ADD COLUMN email_verified_at TEXT;
    `);
  }
}

function migrateEmailVerificationTokensTable(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS email_verification_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES staff_users(id) ON DELETE CASCADE
    );
  `);
}

function migratePasswordResetTokensTable(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES staff_users(id) ON DELETE CASCADE
    );
  `);
}
