// JOB: create the database tables with plain SQL. Run with: npm run db:init
// STACK: PostgreSQL (raw SQL), mirroring the Drizzle definitions in schema.ts + auth-schema.ts.
//
// Why hand-written SQL instead of a migration tool? It works everywhere with no
// CLI, and you can SEE exactly what the database looks like.
// Every statement is "IF NOT EXISTS", so running this twice is harmless.
// If you change schema.ts later, change this file too: the tests run this exact
// SQL, so a mismatch makes them fail.

import { sql } from "drizzle-orm";
import { createDb, type Db } from "./client";

export const INIT_SQL = [
  // --- login tables (used by Better Auth) ---
  `CREATE TABLE IF NOT EXISTS "user" (
    id text PRIMARY KEY,
    name text NOT NULL,
    email text NOT NULL UNIQUE,
    email_verified boolean NOT NULL DEFAULT false,
    image text,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS session (
    id text PRIMARY KEY,
    expires_at timestamp NOT NULL,
    token text NOT NULL UNIQUE,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now(),
    ip_address text,
    user_agent text,
    user_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS account (
    id text PRIMARY KEY,
    account_id text NOT NULL,
    provider_id text NOT NULL,
    user_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
    access_token text,
    refresh_token text,
    id_token text,
    access_token_expires_at timestamp,
    refresh_token_expires_at timestamp,
    scope text,
    password text,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS verification (
    id text PRIMARY KEY,
    identifier text NOT NULL,
    value text NOT NULL,
    expires_at timestamp NOT NULL,
    created_at timestamp DEFAULT now(),
    updated_at timestamp DEFAULT now()
  )`,

  // --- our own tables ---
  // CREATE TYPE has no IF NOT EXISTS, so we catch the "already exists" error.
  `DO $$ BEGIN CREATE TYPE issue_status AS ENUM ('todo', 'in_progress', 'done');
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN CREATE TYPE issue_priority AS ENUM ('low', 'medium', 'high');
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `CREATE TABLE IF NOT EXISTS projects (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS projects_owner_idx ON projects (owner_id)`,
  `CREATE TABLE IF NOT EXISTS issues (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    title text NOT NULL,
    description text NOT NULL DEFAULT '',
    status issue_status NOT NULL DEFAULT 'todo',
    priority issue_priority NOT NULL DEFAULT 'medium',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS issues_project_status_idx ON issues (project_id, status)`,
];

export async function initDb(db: Db) {
  // sql.raw() sends the string to Postgres exactly as written.
  for (const statement of INIT_SQL) await db.execute(sql.raw(statement));
}

// Only run when executed directly (npm run db:init), not when imported by tests.
if (process.argv[1]?.replace(/\\/g, "/").endsWith("src/db/init.ts")) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is not set. Copy .env.example to .env.local and paste your Neon connection string.");
    process.exit(1);
  }
  initDb(createDb(url))
    .then(() => {
      console.log("Tables ready.");
      process.exit(0); // the connection pool would otherwise keep the process alive
    })
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
