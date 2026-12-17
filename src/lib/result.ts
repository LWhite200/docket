// JOB: a typed "success or error" return value for Server Actions.
// STACK: Next.js Server Actions + Zod (the shape every action returns).
//
// Why not just throw? An uncaught error in a Server Action shows the user a
// generic error page and can leak details. Returning a Result lets the UI show
// a friendly message, and TypeScript forces callers to handle both outcomes.

import { z } from "zod";

export type Result<T> =
  | { ok: true; data: T }
  // fieldErrors lets a form show "Title is required" under the right input.
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };

export function success<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function failure(error: string): Result<never> {
  return { ok: false, error };
}

// Converts a Zod validation error into our Result shape.
export function fromZodError(error: z.ZodError): Result<never> {
  const flat = z.flattenError(error);
  // flattenError's inferred type is loose, so we state the shape we expect.
  const fieldErrors = flat.fieldErrors as Record<string, string[] | undefined>;
  // Show the first message as the headline error.
  const first = Object.values(fieldErrors).flat()[0] ?? "Invalid input";
  return { ok: false, error: first, fieldErrors };
}
