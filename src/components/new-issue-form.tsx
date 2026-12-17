"use client";
// JOB: the "add issue" form at the top of a board.
// STACK: React (useActionState) + Next.js Server Actions.

import { useActionState, useEffect, useRef } from "react";
import { createIssue } from "@/actions/issues";
import { PRIORITIES, PRIORITY_LABELS } from "@/lib/constants";

export function NewIssueForm({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(createIssue, null);
  // A ref is a handle to the real DOM element, so we can call .reset() on it.
  const formRef = useRef<HTMLFormElement>(null);

  // After a successful create, clear the inputs.
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-2 rounded-lg border border-white/10 bg-white/[0.03] p-4">
      {/* Hidden input: sends projectId along with the visible fields. */}
      <input type="hidden" name="projectId" value={projectId} />
      <div className="flex flex-wrap gap-3">
        <input
          name="title"
          placeholder="Issue title"
          maxLength={120}
          className="min-w-56 flex-1 rounded-md border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-indigo-400"
        />
        <select
          name="priority"
          defaultValue="medium"
          className="rounded-md border border-white/15 bg-white/5 px-3 py-2 text-sm"
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p} className="bg-[#12151c]">
              {PRIORITY_LABELS[p]}
            </option>
          ))}
        </select>
        <button
          disabled={pending}
          className="rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium hover:bg-indigo-400 disabled:opacity-50"
        >
          {pending ? "Adding…" : "Add issue"}
        </button>
      </div>
      <textarea
        name="description"
        placeholder="Description (optional)"
        rows={2}
        className="w-full rounded-md border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-indigo-400"
      />
      {state && !state.ok && <p className="text-sm text-red-400">{state.error}</p>}
    </form>
  );
}
