"use client";
// JOB: the "Sign out" button in the header.
// STACK: React + Better Auth browser client.

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await authClient.signOut(); // deletes the session row + clears the cookie
        router.push("/login");
        router.refresh();
      }}
      className="text-sm text-white/50 hover:text-white"
    >
      Sign out
    </button>
  );
}
