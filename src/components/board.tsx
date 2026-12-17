"use client";
// JOB: render the three columns and make status changes feel INSTANT.
// STACK: React (useOptimistic) + Next.js Server Actions.
//
// HOW THE OPTIMISTIC UPDATE WORKS (the interview-favorite part):
//
//   props.issues         the REAL data, from the server.
//   optimisticIssues     the real data + a temporary overlay of pending changes.
//
//   1. User picks "In Progress".
//   2. We call applyOptimistic(...). The card jumps columns immediately.
//   3. In the same transition we await the Server Action.
//   4a. SUCCESS: the action calls revalidatePath -> the server component
//       re-renders -> NEW props arrive that already say "in_progress".
//       React drops the overlay; you see the same thing, now backed by the DB.
//   4b. FAILURE: nothing is revalidated, props are unchanged. When the
//       transition finishes React discards the overlay and the card slides back
//       to its old column. We write ZERO rollback code. We just show the error.
//
// Try it: set SIMULATE_STATUS_FAILURE=1 in .env.local and change a status.

import { useOptimistic, useState, useTransition } from "react";
import { updateIssueStatus } from "@/actions/issues";
import { STATUSES, STATUS_LABELS, type Status } from "@/lib/constants";
import { applyStatusChange, groupByStatus, type IssueView } from "@/lib/issues";
import { IssueCard } from "./issue-card";

export function Board({ issues }: { issues: IssueView[] }) {
  // useOptimistic(realState, reducer) -> [stateToRender, addOptimisticUpdate]
  // The reducer says how one pending update changes the state. It must be pure.
  const [optimisticIssues, applyOptimistic] = useOptimistic(
    issues,
    (current: IssueView[], update: { id: string; status: Status }) =>
      applyStatusChange(current, update.id, update.status),
  );

  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function handleStatusChange(id: string, status: Status) {
    setError(null);
    // Optimistic updates MUST happen inside a transition. The overlay lives
    // exactly as long as this async function is running.
    startTransition(async () => {
      applyOptimistic({ id, status }); // 2. instant UI change
      const result = await updateIssueStatus({ id, status }); // 3. real work
      if (!result.ok) setError(result.error); // 4b. tell the user it failed
    });
  }

  // Group the (optimistic) list into columns.
  const columns = groupByStatus(optimisticIssues);

  return (
    <div className="space-y-3">
      {error && (
        <div role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error} The change was reverted.
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        {STATUSES.map((status) => (
          <section key={status} className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
            <h2 className="mb-3 flex items-center justify-between text-sm font-medium text-white/70">
              {STATUS_LABELS[status]}
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">{columns[status].length}</span>
            </h2>
            <ul className="space-y-2">
              {columns[status].map((issue) => (
                <IssueCard key={issue.id} issue={issue} onStatusChange={handleStatusChange} />
              ))}
              {columns[status].length === 0 && <li className="py-4 text-center text-xs text-white/30">Nothing here</li>}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
