"use client";
// JOB: a delete button that calls the deleteProject Server Action.
// STACK: React (useTransition) + Next.js Server Actions.

import { useState, useTransition } from "react";
import { deleteProject } from "@/actions/projects";

export function DeleteProjectButton({ id, name }: { id: string; name: string }) {
  // useTransition gives us `isPending` while the async action runs,
  // without blocking the rest of the UI.
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    // confirm() is crude but effective: deleting is destructive.
    if (!window.confirm(`Delete "${name}" and all of its issues?`)) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteProject({ id });
      // On success the page revalidates and this row disappears by itself.
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="ml-3 text-right">
      <button
        onClick={handleClick}
        disabled={isPending}
        aria-label={`Delete project ${name}`}
        className="text-sm text-white/40 hover:text-red-400 disabled:opacity-50"
      >
        {isPending ? "…" : "Delete"}
      </button>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
