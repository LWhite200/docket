"use client";
// JOB: the browser-side helper for signIn / signUp / signOut.
// Client components (login form, sign-out button) call these; they send
// requests to /api/auth/*, which Better Auth handles on the server.
// STACK: Better Auth (browser side) + React.

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();
