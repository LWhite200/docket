// JOB: answer "who is making this request?" for every page and Server Action.
// STACK: Better Auth (reads the login cookie) + Next.js (headers, redirect).
//
// This is the ONLY place that knows how login works. Every query in
// src/db/queries.ts takes the userId from here and only touches that user's rows.

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

// Returns the session (or null if logged out). Used by the layout header.
export async function getSession() {
  // The browser's cookie arrives in the request headers; Better Auth reads it,
  // looks up the session row in the database, and returns the user.
  return auth.api.getSession({ headers: await headers() });
}

// Returns the logged-in user's id, or sends the visitor to /login.
// redirect() works by throwing, so code after this line only runs when logged in.
export async function requireUserId(): Promise<string> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session.user.id;
}
