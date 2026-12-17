// JOB: fill the database with a demo account + demo data so the app isn't blank.
// Run with: npm run db:seed   (npm run setup does db:init + db:seed)
// Safe to re-run: it keeps the demo user but wipes and recreates their projects.
// STACK: Drizzle ORM + PostgreSQL (data), Better Auth (creates the demo user).

import { eq } from "drizzle-orm";
import { db } from "./index";
import { issues, projects, user } from "./schema";
import { auth } from "../lib/auth";
import { DEMO_EMAIL, DEMO_NAME, DEMO_PASSWORD } from "../lib/demo";

async function getOrCreateDemoUserId(): Promise<string> {
  const existing = await db.select({ id: user.id }).from(user).where(eq(user.email, DEMO_EMAIL));
  if (existing[0]) return existing[0].id;

  // Use Better Auth itself to create the user, so the password is hashed
  // exactly the way login will later expect it.
  const created = await auth.api.signUpEmail({
    body: { name: DEMO_NAME, email: DEMO_EMAIL, password: DEMO_PASSWORD },
  });
  return created.user.id;
}

async function main() {
  const userId = await getOrCreateDemoUserId();

  // Remove old demo data (issues first, they point at projects).
  const old = await db.select({ id: projects.id }).from(projects).where(eq(projects.ownerId, userId));
  for (const p of old) await db.delete(issues).where(eq(issues.projectId, p.id));
  await db.delete(projects).where(eq(projects.ownerId, userId));

  const [project] = await db
    .insert(projects)
    .values({ ownerId: userId, name: "Website Launch" })
    .returning({ id: projects.id });

  await db.insert(issues).values([
    { projectId: project!.id, title: "Design the landing page", description: "Hero, features, pricing.", status: "done", priority: "high" },
    { projectId: project!.id, title: "Set up CI pipeline", description: "Lint, typecheck, test on every push.", status: "done", priority: "medium" },
    { projectId: project!.id, title: "Write the README", description: "Screenshots and a live demo link.", status: "in_progress", priority: "medium" },
    { projectId: project!.id, title: "Add dark mode", description: "", status: "todo", priority: "low" },
    { projectId: project!.id, title: "Fix mobile nav bug", description: "Menu doesn't close after tapping a link.", status: "todo", priority: "high" },
  ]);

  console.log(`Seeded demo user (${DEMO_EMAIL} / ${DEMO_PASSWORD}), 1 project, 5 issues.`);
}

// process.exit: the database connection pool would otherwise keep the script alive.
main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
