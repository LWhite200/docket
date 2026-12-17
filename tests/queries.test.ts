// Integration tests: real SQL against a throwaway in-memory Postgres (PGlite).
// STACK: Vitest testing Drizzle queries.
// The most important test in the project is the last one: authorization.

import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import * as q from "@/db/queries";
import { createTestDb, insertUser } from "./helpers";

let db: Db;

beforeEach(async () => {
  // Fresh empty database for every test, so tests can't affect each other.
  db = await createTestDb();
  // Two users, because projects must belong to real users (foreign key).
  await insertUser(db, "alice");
  await insertUser(db, "mallory");
});

describe("issue queries", () => {
  it("creates an issue that starts as todo, then moves it to in_progress", async () => {
    const projectId = await q.createProject(db, "alice", "Alpha");
    const issueId = await q.createIssue(db, "alice", {
      projectId,
      title: "Write tests",
      description: "",
      priority: "medium",
    });
    expect(issueId).not.toBeNull();

    const changed = await q.setIssueStatus(db, "alice", issueId!, "in_progress");
    expect(changed).toBe(true);

    const [row] = await q.listIssues(db, projectId);
    expect(row?.status).toBe("in_progress");
  });

  it("AUTH GUARD: another user cannot change, edit or delete my issue", async () => {
    const projectId = await q.createProject(db, "alice", "Alpha");
    const issueId = (await q.createIssue(db, "alice", {
      projectId,
      title: "Private",
      description: "",
      priority: "low",
    }))!;

    // "mallory" knows the exact issue id, and STILL gets nothing.
    expect(await q.setIssueStatus(db, "mallory", issueId, "done")).toBe(false);
    expect(
      await q.updateIssue(db, "mallory", { id: issueId, title: "pwned", description: "", priority: "high" }),
    ).toBe(false);
    expect(await q.deleteIssue(db, "mallory", issueId)).toBe(false);
    // ...and can't add issues to alice's project either.
    expect(
      await q.createIssue(db, "mallory", { projectId, title: "spam", description: "", priority: "low" }),
    ).toBeNull();

    // Alice's issue is untouched.
    const [row] = await q.listIssues(db, projectId);
    expect(row?.title).toBe("Private");
    expect(row?.status).toBe("todo");
  });
});

describe("project queries", () => {
  it("deleting a project also deletes its issues (ON DELETE CASCADE)", async () => {
    const projectId = await q.createProject(db, "alice", "Doomed");
    await q.createIssue(db, "alice", { projectId, title: "x", description: "", priority: "low" });

    expect(await q.deleteProject(db, "alice", projectId)).toBe(true);
    expect(await q.listIssues(db, projectId)).toEqual([]); // the issue is gone too
  });

  it("AUTH GUARD: another user cannot see or delete my project", async () => {
    const projectId = await q.createProject(db, "alice", "Mine");

    expect(await q.getProject(db, "mallory", projectId)).toBeUndefined();
    expect(await q.deleteProject(db, "mallory", projectId)).toBe(false);
    expect(await q.getProject(db, "alice", projectId)).toBeDefined(); // still there
  });
});
