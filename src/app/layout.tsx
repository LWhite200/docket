// JOB: the HTML shell wrapped around EVERY page. `children` is the current page.
// The header shows who is logged in (if anyone) and a sign-out button.
// STACK: Next.js App Router (server component) + Better Auth (shows who is logged in).

import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/lib/session";
import { SignOutButton } from "@/components/sign-out-button";
import "./globals.css";

export const metadata: Metadata = {
  title: "Docket",
  description: "A small project and issue tracker built with Next.js, Postgres, Drizzle and Better Auth.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <header className="border-b border-white/10">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <Link href="/" className="text-lg font-semibold tracking-tight">
              Docket
            </Link>
            {session && (
              <div className="flex items-center gap-4">
                <span className="text-sm text-white/60">{session.user.email}</span>
                <SignOutButton />
              </div>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
