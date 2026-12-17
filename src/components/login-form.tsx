"use client";
// JOB: sign in / sign up form, plus the one-click demo account button.
// STACK: React + Better Auth browser client.
//
// Unlike our other forms, this one doesn't call a Server Action. It calls
// Better Auth's browser client, which POSTs to /api/auth/... and gets back a
// session cookie. After that cookie exists, every server page can see who we are.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";

export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // Shared by the form and the demo button.
  async function submit(email: string, password: string, name: string) {
    setError(null);
    setPending(true);
    // Both calls return { data, error } instead of throwing.
    const { error } =
      mode === "signup"
        ? await authClient.signUp.email({ email, password, name: name || email.split("@")[0]! })
        : await authClient.signIn.email({ email, password });
    setPending(false);
    if (error) {
      setError(error.message ?? "Something went wrong. Please try again.");
      return;
    }
    // refresh() makes server components re-run now that we have a cookie.
    router.push("/");
    router.refresh();
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); // stop the browser's default full-page form submit
    const form = new FormData(e.currentTarget);
    void submit(String(form.get("email") ?? ""), String(form.get("password") ?? ""), String(form.get("name") ?? ""));
  }

  async function handleDemo() {
    // The demo user always exists after `npm run setup`, so always sign IN.
    setError(null);
    setPending(true);
    const { error } = await authClient.signIn.email({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
    setPending(false);
    if (error) {
      setError("Demo account not found. Run `npm run setup` first.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  const input = "w-full rounded-md border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-indigo-400";

  return (
    <div className="space-y-4">
      <button
        onClick={handleDemo}
        disabled={pending}
        className="w-full rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium hover:bg-indigo-400 disabled:opacity-50"
      >
        Try Demo Account
      </button>

      <div className="text-center text-xs text-white/40">or {mode === "signin" ? "sign in" : "create an account"}</div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {mode === "signup" && <input name="name" placeholder="Name" className={input} />}
        <input name="email" type="email" required placeholder="Email" className={input} />
        <input name="password" type="password" required minLength={8} placeholder="Password (8+ characters)" className={input} />
        <button disabled={pending} className="w-full rounded-md border border-white/20 px-4 py-2 text-sm hover:bg-white/5 disabled:opacity-50">
          {pending ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>

      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

      <button
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        className="w-full text-center text-xs text-white/50 hover:text-white"
      >
        {mode === "signin" ? "No account? Sign up" : "Have an account? Sign in"}
      </button>
    </div>
  );
}
