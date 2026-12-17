// JOB: shown when notFound() is called in the project page
// (bad id, or a project that isn't yours).
// STACK: Next.js App Router (custom 404 page).

import Link from "next/link";

export default function ProjectNotFound() {
  return (
    <div className="space-y-2">
      <h1 className="text-xl font-semibold">Project not found</h1>
      <Link href="/" className="text-indigo-400 hover:underline">
        Back to projects
      </Link>
    </div>
  );
}
