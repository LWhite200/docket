// JOB: define the `Db` type, and build a Drizzle client for a real Postgres server.
// STACK: Drizzle ORM + PostgreSQL (via the `pg` driver).
//
// `Db` is deliberately the GENERIC Drizzle Postgres type, not "the pg client".
// That lets the very same query code run against:
//   - Neon / any Postgres server in the real app   (this file, via `pg`)
//   - PGlite, a tiny in-memory Postgres in tests   (see tests/helpers.ts)

import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export function createDb(connectionString: string): Db {
  // A Pool keeps a few connections open and reuses them (opening a new
  // connection per query is slow). `max: 5` keeps us friendly to Neon's free tier.
  const pool = new Pool({ connectionString, max: 5 });
  return drizzle(pool, { schema });
}
