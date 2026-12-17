// Tests for the pure helpers behind the board and the optimistic update.
// STACK: Vitest testing plain TypeScript (the logic React's useOptimistic runs).

import { describe, expect, it } from "vitest";
import { applyStatusChange, groupByStatus, isStatus } from "@/lib/issues";

const make = (id: string, status: "todo" | "in_progress" | "done") => ({ id, status });

describe("groupByStatus", () => {
  it("puts issues in the right column and keeps empty columns", () => {
    const groups = groupByStatus([make("a", "todo"), make("b", "done"), make("c", "todo")]);
    expect(groups.todo.map((i) => i.id)).toEqual(["a", "c"]);
    expect(groups.done.map((i) => i.id)).toEqual(["b"]);
    expect(groups.in_progress).toEqual([]); // key exists even when empty
  });
});

describe("applyStatusChange (the optimistic reducer)", () => {
  it("changes only the targeted issue", () => {
    const next = applyStatusChange([make("a", "todo"), make("b", "todo")], "a", "in_progress");
    expect(next.find((i) => i.id === "a")?.status).toBe("in_progress");
    expect(next.find((i) => i.id === "b")?.status).toBe("todo");
  });

  it("does not mutate the original array (React relies on this)", () => {
    const original = [make("a", "todo")];
    const next = applyStatusChange(original, "a", "done");
    expect(original[0]?.status).toBe("todo");
    expect(next).not.toBe(original);
  });
});

describe("isStatus", () => {
  it("accepts valid values and rejects everything else", () => {
    expect(isStatus("done")).toBe(true);
    expect(isStatus("DONE")).toBe(false);
    expect(isStatus("")).toBe(false);
  });
});
