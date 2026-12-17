// JOB: build a Better Auth instance for a given database.
// It's a function (not a global) so tests can use an in-memory database.
// The real app instance lives in src/lib/auth.ts.
// STACK: Better Auth (login, signup, sessions), storing data via Drizzle ORM in PostgreSQL.

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import type { Db } from "../db/client";
import * as schema from "../db/schema";

export function createAuth(db: Db) {
  return betterAuth({
    // Tell Better Auth to store users/sessions through our Drizzle connection.
    database: drizzleAdapter(db, { provider: "pg", schema }),
    // Email + password login. (Google/GitHub login would be added here too.)
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    // Signs the session cookie. In production this MUST be a long random secret
    // set as an environment variable (see .env.example).
    secret: process.env.BETTER_AUTH_SECRET,
    // Lets login/signup/logout set cookies when called from Server Actions.
    // Must be the LAST plugin in the list.
    plugins: [nextCookies()],
  });
}
