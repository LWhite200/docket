"use server";
// JOB: Server Actions for issues. Same 4-step pattern as projects.ts:
// validate -> authenticate -> do the work -> revalidate + return a Result.
// STACK: Next.js Server Actions, using Zod, Better Auth, Drizzle (via queries.ts).

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import * as q from "@/db/queries";
import { requireUserId } from "@/lib/session";
import { failure, fromZodError, success, type Result } from "@/lib/result";
import {
  createIssueSchema,
  idSchema,
  updateIssueSchema,
  updateStatusSchema,
} from "@/validation/schemas";

// Tells Next.js: "the data behind every /projects/[id] page changed, re-fetch
// it". Without this the page would keep showing stale data.
function refreshBoard() {
  revalidatePath("/projects/[id]", "page");
  revalidatePath("/"); // the home page shows issue counts
}

export async function createIssue(
  _prev: Result<null> | null,
  formData: FormData,
): Promise<Result<null>> {
  const parsed = createIssueSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  const userId = await requireUserId();

  try {
    const id = await q.createIssue(db, userId, parsed.data);
    if (!id) return failure("Project not found.");
  } catch (e) {
    console.error("createIssue failed", e);
    return failure("Could not create the issue. Please try again.");
  }

  refreshBoard();
  return success(null);
}

export async function updateIssue(
  _prev: Result<null> | null,
  formData: FormData,
): Promise<Result<null>> {
  const parsed = updateIssueSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  const userId = await requireUserId();

  try {
    const updated = await q.updateIssue(db, userId, parsed.data);
    if (!updated) return failure("Issue not found.");
  } catch (e) {
    console.error("updateIssue failed", e);
    return failure("Could not save changes. Please try again.");
  }

  refreshBoard();
  return success(null);
}

// THE action behind the optimistic status dropdown (see board.tsx).
export async function updateIssueStatus(input: unknown): Promise<Result<null>> {
  // 1. Validate
  const parsed = updateStatusSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  // DEMO ONLY: set SIMULATE_STATUS_FAILURE=1 in .env.local to make every status
  // change fail after 1 second. Lets you watch the optimistic UI roll back.
  if (process.env.SIMULATE_STATUS_FAILURE === "1") {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return failure("Simulated server failure (SIMULATE_STATUS_FAILURE=1).");
  }

  // 2. Authenticate
  const userId = await requireUserId();

  // 3. Do the work. queries.ts only updates the row if the user owns it.
  try {
    const updated = await q.setIssueStatus(db, userId, parsed.data.id, parsed.data.status);
    if (!updated) return failure("Issue not found.");
  } catch (e) {
    console.error("updateIssueStatus failed", e);
    return failure("Could not update the status. Please try again.");
  }

  // 4. Revalidate + return
  refreshBoard();
  return success(null);
}

export async function deleteIssue(input: unknown): Promise<Result<null>> {
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const userId = await requireUserId();

  try {
    const deleted = await q.deleteIssue(db, userId, parsed.data.id);
    if (!deleted) return failure("Issue not found.");
  } catch (e) {
    console.error("deleteIssue failed", e);
    return failure("Could not delete the issue. Please try again.");
  }

  refreshBoard();
  return success(null);
}
