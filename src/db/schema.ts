// JOB: define OUR database tables (projects, issues) as TypeScript.
// STACK: Drizzle ORM (describes the tables) on PostgreSQL (where they live).
//
// Drizzle reads these definitions to give every query in queries.ts full
// autocomplete and type checking. The actual CREATE TABLE statements are in
// init.ts (run once with `npm run db:init`); keep the two in sync.
//
// Relationships:   user 1 ──< many projects 1 ──< many issues
// (`user` comes from auth-schema.ts, which Better Auth manages.)

import { index, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
// Relative import (not "@/") because standalone scripts (tsx) don't always resolve "@/".
import { PRIORITIES, STATUSES } from "../lib/constants";
import { user } from "./auth-schema";

// Re-export the auth tables so anything importing "schema" sees all tables.
export * from "./auth-schema";

// A Postgres ENUM: the DATABASE itself refuses any value not in the list.
// That is a second safety net behind Zod validation.
// (Adding a status later means `ALTER TYPE issue_status ADD VALUE ...`.)
export const issueStatus = pgEnum("issue_status", STATUSES);
export const issuePriority = pgEnum("issue_priority", PRIORITIES);

export const projects = pgTable(
  "projects",
  {
    // uuid = a random 128-bit id. Hard to guess, unlike 1, 2, 3 in a URL.
    id: uuid("id").primaryKey().defaultRandom(),
    // FOREIGN KEY to the user who owns this project. Postgres enforces it:
    // you can't create a project for a user that doesn't exist.
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // INDEX: every "my projects" query filters by owner_id. Without an index
    // Postgres reads every row; with it, it jumps straight to the owner's rows.
    index("projects_owner_idx").on(table.ownerId),
  ],
);

export const issues = pgTable(
  "issues",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // onDelete "cascade": deleting a project automatically deletes its issues.
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    status: issueStatus("status").notNull().default("todo"),
    priority: issuePriority("priority").notNull().default("medium"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // COMPOSITE INDEX (project_id, status). The board loads "all issues in
    // project X"; this index serves that (leftmost column) AND per-column filters.
    index("issues_project_status_idx").on(table.projectId, table.status),
  ],
);
