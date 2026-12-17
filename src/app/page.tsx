// JOB: the home page: list my projects + a form to create one.
// STACK: Next.js App Router (server component) + Drizzle (loads data) + Better Auth (who is asking).
//
// This is a SERVER COMPONENT (the default in the App Router). It runs only on
// the server, so it can query the database directly. No API route, no fetch().
// The browser receives finished HTML.

import Link from "next/link";
import { db } from "@/db";
import { listProjectsWithCounts } from "@/db/queries";
import { requireUserId } from "@/lib/session";
import { NewProjectForm } from "@/components/new-project-form";
import { DeleteProjectButton } from "@/components/delete-project-button";

// This page reads from the DB, so it must render per request, not at build time.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const userId = await requireUserId();
  const projects = await listProjectsWithCounts(db, userId);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Projects</h1>
        <p className="mt-1 text-sm text-white/60">Create a project, then add issues to its board.</p>
      </div>

      <NewProjectForm />

      {projects.length === 0 ? (
        <p className="text-white/60">No projects yet. Create your first one above.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <li key={p.id} className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] p-4">
              <Link href={`/projects/${p.id}`} className="min-w-0 flex-1">
                <div className="truncate font-medium">{p.name}</div>
                <div className="text-sm text-white/50">
                  {p.issueCount} {p.issueCount === 1 ? "issue" : "issues"}
                </div>
              </Link>
              <DeleteProjectButton id={p.id} name={p.name} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
