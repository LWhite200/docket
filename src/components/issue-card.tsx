"use client";
// JOB: one issue card: status dropdown (optimistic), edit form, delete button.
// STACK: React client component + Next.js Server Actions.

import { useActionState, useState, useTransition } from "react";
import { deleteIssue, updateIssue } from "@/actions/issues";
import { PRIORITIES, PRIORITY_LABELS, STATUSES, STATUS_LABELS, type Status } from "@/lib/constants";
import { isStatus, type IssueView } from "@/lib/issues";

const PRIORITY_STYLES = {
  low: "bg-sky-500/15 text-sky-300",
  medium: "bg-amber-500/15 text-amber-300",
  high: "bg-red-500/15 text-red-300",
} as const;

export function IssueCard({
  issue,
  onStatusChange,
}: {
  issue: IssueView;
  // The parent (Board) owns the optimistic logic; the card just reports the choice.
  onStatusChange: (id: string, status: Status) => void;
}) {
  const [isDeleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [editState, editAction, isSaving] = useActionState(updateIssue, null);

  function handleDelete() {
    if (!window.confirm(`Delete "${issue.title}"?`)) return;
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteIssue({ id: issue.id });
      if (!result.ok) setDeleteError(result.error);
    });
  }

  return (
    <li className="rounded-md border border-white/10 bg-[#12151c] p-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-medium">{issue.title}</h3>
        <span className={`shrink-0 rounded px-1.5 py-0.5 text-xs ${PRIORITY_STYLES[issue.priority]}`}>
          {PRIORITY_LABELS[issue.priority]}
        </span>
      </div>
      {issue.description && <p className="mt-1 text-xs text-white/50">{issue.description}</p>}

      <div className="mt-3 flex items-center justify-between gap-2">
        {/* CONTROLLED select: its value always comes from props. When an
            optimistic update changes `issue.status`, the dropdown follows. */}
        <select
          aria-label={`Status of ${issue.title}`}
          value={issue.status}
          onChange={(e) => {
            // e.target.value is just a string; the type guard proves it's a Status.
            if (isStatus(e.target.value)) onStatusChange(issue.id, e.target.value);
          }}
          className="rounded border border-white/15 bg-white/5 px-2 py-1 text-xs"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s} className="bg-[#12151c]">
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="text-xs text-white/40 hover:text-red-400 disabled:opacity-50"
        >
          {isDeleting ? "…" : "Delete"}
        </button>
      </div>
      {deleteError && <p className="mt-1 text-xs text-red-400">{deleteError}</p>}

      {/* <details> is a native HTML disclosure widget: free open/close behavior. */}
      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-white/40 hover:text-white/70">Edit</summary>
        <form action={editAction} className="mt-2 space-y-2">
          <input type="hidden" name="id" value={issue.id} />
          <input
            name="title"
            defaultValue={issue.title}
            maxLength={120}
            className="w-full rounded border border-white/15 bg-white/5 px-2 py-1 text-xs"
          />
          <textarea
            name="description"
            defaultValue={issue.description}
            rows={2}
            className="w-full rounded border border-white/15 bg-white/5 px-2 py-1 text-xs"
          />
          <div className="flex items-center gap-2">
            <select
              name="priority"
              defaultValue={issue.priority}
              className="rounded border border-white/15 bg-white/5 px-2 py-1 text-xs"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p} className="bg-[#12151c]">
                  {PRIORITY_LABELS[p]}
                </option>
              ))}
            </select>
            <button disabled={isSaving} className="rounded bg-indigo-500 px-3 py-1 text-xs hover:bg-indigo-400 disabled:opacity-50">
              {isSaving ? "Saving…" : "Save"}
            </button>
          </div>
          {editState && !editState.ok && <p className="text-xs text-red-400">{editState.error}</p>}
        </form>
      </details>
    </li>
  );
}
