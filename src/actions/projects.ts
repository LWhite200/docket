"use server";
// JOB: Server Actions for projects. A Server Action is a function that runs ON
// THE SERVER but can be called from a React component like a normal function;
// Next.js turns the call into a POST request behind the scenes.
// STACK: Next.js Server Actions, using Zod, Better Auth, Drizzle (via queries.ts).
//
// Every action here follows the same 4 steps (memorize this pattern):
//   1. VALIDATE input with Zod       (never trust the browser)
//   2. AUTHENTICATE: who is asking?  (requireUserId)
//   3. DO THE WORK via queries.ts    (which also checks ownership)
//   4. REVALIDATE the cache, return a typed Result

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import * as q from "@/db/queries";
import { requireUserId } from "@/lib/session";
import { failure, fromZodError, success, type Result } from "@/lib/result";
import { createProjectSchema, idSchema } from "@/validation/schemas";

// Used with React's useActionState, so the signature is (previousState, formData).
export async function createProject(
  _prev: Result<null> | null,
  formData: FormData,
): Promise<Result<null>> {
  // 1. Validate. Object.fromEntries turns FormData into a plain object.
  const parsed = createProjectSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  // 2. Authenticate.
  const userId = await requireUserId();

  // 3. Do the work.
  let projectId: string;
  try {
    projectId = await q.createProject(db, userId, parsed.data.name);
  } catch (e) {
    console.error("createProject failed", e);
    return failure("Could not create the project. Please try again.");
  }

  // 4. Revalidate + go to the new board.
  // redirect() works by THROWING a special error, so it must be OUTSIDE the
  // try/catch above, or we would swallow it.
  revalidatePath("/");
  redirect(`/projects/${projectId}`);
}

// Called from a button's onClick, so it takes a plain object instead of FormData.
// `input: unknown` is deliberate: Zod proves what it really is.
export async function deleteProject(input: unknown): Promise<Result<null>> {
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const userId = await requireUserId();

  try {
    const deleted = await q.deleteProject(db, userId, parsed.data.id);
    if (!deleted) return failure("Project not found.");
  } catch (e) {
    console.error("deleteProject failed", e);
    return failure("Could not delete the project. Please try again.");
  }

  revalidatePath("/");
  return success(null);
}
