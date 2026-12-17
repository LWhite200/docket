// JOB: the one API route Better Auth needs. [...all] is a catch-all, so this
// single file handles /api/auth/sign-in/email, /sign-up/email, /sign-out, etc.
// STACK: Better Auth, mounted as a Next.js route handler.

import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

export const { GET, POST } = toNextJsHandler(auth);
