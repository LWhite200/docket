// JOB: export THE database connection the running app uses.
// STACK: PostgreSQL hosted on Neon, reached through Drizzle ORM.
//
// The connection string comes from the DATABASE_URL environment variable:
//   locally    -> .env.local   (copy .env.example and paste your Neon URL)
//   production -> Vercel's "Environment Variables" screen
// Same code both places; only the variable changes.

import { createDb, type Db } from "./client";

// If DATABASE_URL is missing we still build the client (so `next build` and CI,
// which never query the database, don't crash). The fake hostname below makes
// the error obvious if you forget: "getaddrinfo ENOTFOUND set-DATABASE_URL-in-env-local".
const MISSING = "postgresql://user:pass@set-DATABASE_URL-in-env-local.invalid:5432/db";

// In dev, Next.js reloads modules constantly. Stashing the client on `globalThis`
// stops it from opening a NEW connection pool on every reload (which would
// quickly exhaust the database's connection limit).
const globalForDb = globalThis as unknown as { __db?: Db };

export const db: Db = (globalForDb.__db ??= createDb(process.env.DATABASE_URL ?? MISSING));
