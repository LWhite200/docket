// JOB: the /login page. A thin server component that renders the client form.
// If you're already logged in, skip straight to the home page.
// STACK: Next.js App Router + Better Auth.

import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  return (
    <div className="mx-auto max-w-sm space-y-6">
      <h1 className="text-2xl font-semibold">Welcome to Docket</h1>
      <LoginForm />
    </div>
  );
}
