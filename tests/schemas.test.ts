// Tests for the Zod schemas: "what input does the server accept or reject?"
// STACK: Vitest testing Zod.

import { describe, expect, it } from "vitest";
import { createIssueSchema, updateStatusSchema } from "@/validation/schemas";

const ID = "3f1c2a54-8c1e-4b8e-9d57-0a9b1c2d3e4f"; // any valid uuid

describe("createIssueSchema", () => {
  it("trims the title and defaults priority to medium", () => {
    const parsed = createIssueSchema.parse({ projectId: ID, title: "  Fix bug  " });
    expect(parsed.title).toBe("Fix bug");
    expect(parsed.priority).toBe("medium");
    expect(parsed.description).toBe("");
  });

  it("rejects a title that is only whitespace", () => {
    const result = createIssueSchema.safeParse({ projectId: ID, title: "   " });
    expect(result.success).toBe(false);
  });

  it("rejects a priority that isn't in the allowed list", () => {
    const result = createIssueSchema.safeParse({ projectId: ID, title: "x", priority: "urgent" });
    expect(result.success).toBe(false);
  });
});

describe("ids", () => {
  it("rejects an id that isn't a uuid (e.g. someone editing the URL)", () => {
    expect(updateStatusSchema.safeParse({ id: "nope", status: "done" }).success).toBe(false);
  });
});

describe("updateStatusSchema", () => {
  it("accepts every real status", () => {
    for (const status of ["todo", "in_progress", "done"]) {
      expect(updateStatusSchema.safeParse({ id: ID, status }).success).toBe(true);
    }
  });

  it("rejects an invented status (someone hand-crafting a request)", () => {
    expect(updateStatusSchema.safeParse({ id: ID, status: "hacked" }).success).toBe(false);
  });
});
