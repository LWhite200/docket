"use client";
// JOB: the "create project" form.
// STACK: React (useActionState) + Next.js Server Actions.
//
// "use client" marks a CLIENT COMPONENT: it ships JavaScript to the browser so
// it can hold state and react to events. Server components can't do that.
// Rule of thumb: stay on the server by default, add "use client" only for
// interactivity (forms with live errors, buttons with state).

import { useActionState } from "react";
import { createProject } from "@/actions/projects";

export function NewProjectForm() {
  // useActionState(action, initialState) returns:
  //   state      -> whatever the action last returned (null at first)
  //   formAction -> pass this to <form action={...}>
  //   pending    -> true while the action runs (disable the button)
  const [state, formAction, pending] = useActionState(createProject, null);

  return (
    <form action={formAction} className="flex flex-wrap items-start gap-3">
      <div>
        <input
          name="name" // becomes a key in FormData -> validated by createProjectSchema
          placeholder="New project name"
          maxLength={60}
          className="w-64 rounded-md border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-indigo-400"
        />
        {state && !state.ok && <p className="mt-1 text-sm text-red-400">{state.error}</p>}
      </div>
      <button
        disabled={pending}
        className="rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium hover:bg-indigo-400 disabled:opacity-50"
      >
        {pending ? "Creating…" : "Create project"}
      </button>
    </form>
  );
}
