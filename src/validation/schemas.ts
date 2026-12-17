// JOB: describe what valid input looks like, using Zod.
// STACK: Zod.
//
// NEVER trust data from the browser. Even if our form only offers 3 statuses,
// anyone can send any request to a Server Action by hand. Every action runs
// its input through one of these schemas first.

import { z } from "zod";
import { PRIORITIES, STATUSES } from "@/lib/constants";

// .trim() strips surrounding whitespace BEFORE the length checks run,
// so "   " counts as empty.
const title = z.string().trim().min(1, "Title is required").max(120, "Title is too long (max 120)");
const description = z.string().trim().max(2000, "Description is too long (max 2000)").default("");
// Our ids are uuids (see schema.ts). Rejecting anything else here also stops
// garbage like "nope" from ever reaching Postgres, which would throw an error.
const id = z.uuid("Invalid id");

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required").max(60, "Name is too long (max 60)"),
});

export const createIssueSchema = z.object({
  projectId: id,
  title,
  description,
  priority: z.enum(PRIORITIES).default("medium"),
});

export const updateIssueSchema = z.object({
  id,
  title,
  description,
  priority: z.enum(PRIORITIES),
});

export const updateStatusSchema = z.object({
  id,
  status: z.enum(STATUSES),
});

export const idSchema = z.object({ id });
