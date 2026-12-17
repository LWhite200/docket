// JOB: the board page for one project. A server component: it loads data on
// the server, then hands plain props to the interactive <Board /> client component.
// STACK: Next.js App Router (dynamic route) + Drizzle (loads data) + Zod (checks the id).

import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { getProject, listIssues } from "@/db/queries";
import { requireUserId } from "@/lib/session";
import type { IssueView } from "@/lib/issues";
import { Board } from "@/components/board";
import { NewIssueForm } from "@/components/new-issue-form";

export const dynamic = "force-dynamic";

// In Next 16, `params` is a Promise: you must await it.
export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // A URL like /projects/nope is not a valid uuid; answer 404 before querying Postgres.
  if (!z.uuid().safeParse(id).success) notFound();
  const userId = await requireUserId();

  // getProject filters by owner too, so someone else's project id gives a 404,
  // exactly like an id that doesn't exist.
  const project = await getProject(db, userId, id);
  if (!project) notFound();

  const rows = await listIssues(db, project.id);

  // Map DB rows -> plain UI objects. This is the boundary between "database
  // shape" and "what the UI needs" (no Date objects crossing into the client).
  const issues: IssueView[] = rows.map((r) => ({
    id: r.id,
    projectId: r.projectId,
    title: r.title,
    description: r.description,
    status: r.status,
    priority: r.priority,
  }));

  return (
    <div className="space-y-6">
      <div>
        <Link href="/" className="text-sm text-white/50 hover:text-white">
          ← All projects
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">{project.name}</h1>
      </div>

      <NewIssueForm projectId={project.id} />
      <Board issues={issues} />
    </div>
  );
}
