// JOB: THE auth instance the running app uses (server-side only).
// Used by the /api/auth route, by session.ts, and by the seed script.
// STACK: Better Auth (the real instance), connected to PostgreSQL through Drizzle.

import { db } from "../db";
import { createAuth } from "./auth-config";

export const auth = createAuth(db);
