// JOB: shared test setup: a throwaway Postgres database for each test.
// STACK: Vitest + PGlite (a real Postgres engine compiled to WebAssembly, so
// tests need no installed database and no internet) + Drizzle ORM.

import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { initDb } from "@/db/init";
import type { Db } from "@/db/client";
import * as schema from "@/db/schema";

// Fresh, empty, in-memory database with all tables created by the SAME SQL
// that `npm run db:init` runs against Neon.
export async function createTestDb(): Promise<Db> {
  // PGlite's Drizzle type differs from the `pg` one only in how raw results are
  // shaped; every query we use behaves identically, so we treat it as our `Db`.
  const db = drizzle(new PGlite(), { schema }) as unknown as Db;
  await initDb(db);
  return db;
}

// Projects have a foreign key to `user`, so tests must create real user rows first.
export async function insertUser(db: Db, id: string) {
  await db.insert(schema.user).values({ id, name: id, email: `${id}@example.com` });
  return id;
}
