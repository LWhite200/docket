// JOB: ALL database reads/writes live here. Nothing else touches `issues` or
// `projects` directly. Server Actions and pages call these functions.
// STACK: Drizzle ORM building SQL for PostgreSQL.
//
// Two rules every function follows:
//  1. It takes `db` as the first argument (so tests can pass an in-memory DB).
//  2. Anything that changes data also takes `userId` and only affects rows
//     the user OWNS. This is the authorization layer: even if someone forges a
//     request with another user's issue id, the WHERE clause matches 0 rows.
//
// Write functions return `boolean` (did a row change?) so callers can tell
// "not found / not yours" apart from success. We detect that with `.returning()`:
// Postgres hands back the rows it changed, and an empty list means nothing matched.

import { and, count, desc, eq, inArray } from "drizzle-orm";
import type { Db } from "./client";
import { issues, projects } from "./schema";
import type { Priority, Status } from "../lib/constants";

// A SQL subquery: "the ids of all projects owned by this user".
// Reused below as: WHERE issues.project_id IN (<this>).
// Building the ownership check INTO the same statement (instead of SELECT first,
// then UPDATE) means there is no gap between checking and changing the row.
function ownedProjectIds(db: Db, userId: string) {
  return db.select({ id: projects.id }).from(projects).where(eq(projects.ownerId, userId));
}

// ---------- reads ----------

export async function listProjectsWithCounts(db: Db, userId: string) {
  return db
    .select({
      id: projects.id,
      name: projects.name,
      createdAt: projects.createdAt,
      // LEFT JOIN so projects with zero issues still appear (count = 0).
      issueCount: count(issues.id),
    })
    .from(projects)
    .leftJoin(issues, eq(issues.projectId, projects.id))
    .where(eq(projects.ownerId, userId))
    .groupBy(projects.id)
    .orderBy(desc(projects.createdAt));
}

// Returns undefined if the project doesn't exist OR belongs to someone else.
// (We deliberately don't distinguish: that would leak which ids exist.)
export async function getProject(db: Db, userId: string, id: string) {
  const rows = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, id), eq(projects.ownerId, userId)));
  return rows[0];
}

export async function listIssues(db: Db, projectId: string) {
  return db
    .select()
    .from(issues)
    .where(eq(issues.projectId, projectId))
    .orderBy(issues.createdAt);
}

// ---------- writes ----------

export async function createProject(db: Db, userId: string, name: string) {
  // .returning() = "INSERT ... RETURNING id": Postgres tells us the new row's id.
  const [row] = await db.insert(projects).values({ ownerId: userId, name }).returning({ id: projects.id });
  return row!.id;
}

export async function deleteProject(db: Db, userId: string, id: string): Promise<boolean> {
  // The issues vanish too: the foreign key is ON DELETE CASCADE (see schema.ts).
  const rows = await db
    .delete(projects)
    .where(and(eq(projects.id, id), eq(projects.ownerId, userId)))
    .returning({ id: projects.id });
  return rows.length > 0;
}

type NewIssue = { projectId: string; title: string; description: string; priority: Priority };

// Returns the new id, or null if the project isn't the user's.
export async function createIssue(db: Db, userId: string, input: NewIssue) {
  const project = await getProject(db, userId, input.projectId);
  if (!project) return null;
  const [row] = await db.insert(issues).values(input).returning({ id: issues.id });
  return row!.id;
}

type IssueEdit = { id: string; title: string; description: string; priority: Priority };

export async function updateIssue(db: Db, userId: string, input: IssueEdit): Promise<boolean> {
  const rows = await db
    .update(issues)
    .set({
      title: input.title,
      description: input.description,
      priority: input.priority,
      updatedAt: new Date(),
    })
    .where(and(eq(issues.id, input.id), inArray(issues.projectId, ownedProjectIds(db, userId))))
    .returning({ id: issues.id });
  return rows.length > 0;
}

// The function behind the Todo -> In Progress -> Done dropdown.
export async function setIssueStatus(
  db: Db,
  userId: string,
  id: string,
  status: Status,
): Promise<boolean> {
  const rows = await db
    .update(issues)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(issues.id, id), inArray(issues.projectId, ownedProjectIds(db, userId))))
    .returning({ id: issues.id });
  // Empty list = no such issue, OR it isn't yours.
  return rows.length > 0;
}

export async function deleteIssue(db: Db, userId: string, id: string): Promise<boolean> {
  const rows = await db
    .delete(issues)
    .where(and(eq(issues.id, id), inArray(issues.projectId, ownedProjectIds(db, userId))))
    .returning({ id: issues.id });
  return rows.length > 0;
}
