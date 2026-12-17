// JOB: the single source of truth for the allowed status/priority values.
// The DB schema, Zod validation and UI all import from here, so a new status
// (say "in_review") is added in ONE place and TypeScript flags everything else.
// STACK: TypeScript. These values feed Drizzle (DB enums), Zod (validation) and React (UI).

// `as const` makes this a tuple of literal types instead of string[].
export const STATUSES = ["todo", "in_progress", "done"] as const;
export const PRIORITIES = ["low", "medium", "high"] as const;

// (typeof STATUSES)[number] = "todo" | "in_progress" | "done"
export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];

// Record<Status, string> forces us to label EVERY status, or tsc errors.
export const STATUS_LABELS: Record<Status, string> = {
  todo: "Todo",
  in_progress: "In Progress",
  done: "Done",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};
