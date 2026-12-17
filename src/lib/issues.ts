// JOB: pure functions (no DB, no React) for working with lists of issues.
// "Pure" = same input, same output, no side effects. That makes them trivial
// to unit test (see tests/issues.test.ts).
// STACK: React (the reducer behind useOptimistic) written as plain TypeScript.

import { STATUSES, type Priority, type Status } from "./constants";

// The shape the UI works with: plain data, no Date objects or DB internals.
export type IssueView = {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
};

// Turns a flat list into { todo: [...], in_progress: [...], done: [...] }.
// Every status key always exists (even if empty) so the board can render
// all three columns without checking for undefined.
export function groupByStatus<T extends { status: Status }>(
  issues: T[],
): Record<Status, T[]> {
  const groups = { todo: [], in_progress: [], done: [] } as Record<Status, T[]>;
  for (const issue of issues) {
    groups[issue.status].push(issue);
  }
  return groups;
}

// Returns a NEW array where one issue has a new status. Never mutates the
// input: React compares by reference, so mutating state causes missed updates.
// This is the "reducer" for the optimistic UI in board.tsx.
export function applyStatusChange<T extends { id: string; status: Status }>(
  issues: T[],
  id: string,
  status: Status,
): T[] {
  return issues.map((issue) => (issue.id === id ? { ...issue, status } : issue));
}

// Type guard: narrows an unknown string to Status. Used for <select> values,
// which the browser always hands us as plain strings.
export function isStatus(value: string): value is Status {
  return (STATUSES as readonly string[]).includes(value);
}
