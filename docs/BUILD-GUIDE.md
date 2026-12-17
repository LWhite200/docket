# Docket: Build Guide

Your map for building Docket, rebuilding it from scratch, and explaining it in an interview. Keep this open in VS Code (`Ctrl+Shift+V` shows a nicely formatted preview).

**What Docket is:** a small issue tracker. Log in, create projects, add issues, and move them between Todo / In Progress / Done with instant (optimistic) updates. Each user only sees their own data.

**The one-line flow to memorize:**

```
Browser (React) → Next.js Server Action → Auth check + Zod validation → Drizzle query → Neon PostgreSQL
```

Every source file starts with a `// JOB:` line (what it does) and a `// STACK:` line (which part of the stack it belongs to), so you can always tell where you are.

---

## 1. Where things stand

| Stack part | Status | What exists | What's left |
|---|---|---|---|
| **Next.js + TypeScript** | ✅ Done | Pages, layout, Server Actions, strict TypeScript, Tailwind styling | Your own features (Phase 10) |
| **PostgreSQL on Neon** | 🟡 Code done, **you** must create the Neon database | Postgres tables, enums, foreign keys, indexes; verified against a real Postgres connection | Create a free Neon project and paste its URL into `.env.local` (Phase 2) |
| **Drizzle ORM** | ✅ Done | `schema.ts`, typed queries in `queries.ts` | Optional: learn real migrations (`drizzle-kit generate`) |
| **Better Auth** | ✅ Done | Email + password sign up/in/out, cookie sessions, one-click demo account | Optional: GitHub login, password reset |
| **Zod** | ✅ Done | Every Server Action validates its input | |
| **Vitest** | ✅ Done | 17 tests (validation, auth, ownership, status logic, cascade delete) | Add a test for each feature you add |
| **GitHub Actions** | 🟡 Workflow written, not yet run | `.github/workflows/ci.yml` | Push to GitHub and get a green check (Phase 8) |
| **Vercel** | ⬜ Not started | | Deploy and put the live URL on your README (Phase 9) |

Not yet true: nothing runs on your machine until you create the Neon database. Everything else is ready.

---

## 2. How to use this guide

There are two ways to learn from this project. Do both.

1. **Read pass:** go phase by phase (below). Open the listed files, read the comments, run the check at the end of each phase.
2. **Rebuild pass:** after a phase, do its **Blank-file check**: delete one function, rewrite it from memory, run `npm test`. If you can, you own that part.

Rule: don't start the next phase until you can explain the last one out loud.

---

## 3. Phases (each one names the stack part)

### Phase 1: Next.js + TypeScript (the app shell)

**Stack part:** Next.js (App Router), React, TypeScript, Tailwind.

**What it is:** one codebase for both the website and its backend. The folder structure IS the routing: `src/app/page.tsx` is `/`, `src/app/login/page.tsx` is `/login`, `src/app/projects/[id]/page.tsx` is `/projects/<any id>`.

**Key idea: server vs client components.** Files are *server components* by default (run only on the server, can read the database directly). A file starting with `"use client"` runs in the browser too, so it can hold state and handle clicks. Rule of thumb: stay on the server unless you need interactivity.

**Files:** `src/app/layout.tsx` (shell around every page), `src/app/page.tsx` (project list), `src/app/projects/[id]/page.tsx` (board), `tsconfig.json` (strict mode on), `eslint.config.mjs` (bans `any`).

**To rebuild from nothing:**
```
npx create-next-app@latest docket --ts --tailwind --app --src-dir
cd docket
npm install drizzle-orm pg better-auth zod
npm install -D vitest tsx @types/pg @electric-sql/pglite
```

**Check:** `npm run typecheck` and `npm run lint` print no errors.

**Blank-file check:** write a new page `src/app/about/page.tsx` that shows "About Docket" and visit `/about`.

---

### Phase 2: PostgreSQL on Neon (the database)

**Stack part:** PostgreSQL, hosted on Neon.

**What it is:** Postgres stores your data in tables with rules the database itself enforces (foreign keys, unique emails, allowed enum values). Neon hosts one for free, in the cloud, so you don't install anything.

**Do this once (you):**
1. Go to neon.com, sign up (GitHub login is easiest) and create a project named `docket`.
2. Click **Connect**, turn on **Connection pooling**, and copy the connection string (it contains `-pooler` in the host).
3. In VS Code, copy `.env.example` to a new file named `.env.local` (same folder). Paste your string after `DATABASE_URL=`. Set `BETTER_AUTH_SECRET` to any long random text.
   - PowerShell, to make a secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   - If you later get an error mentioning `channel_binding`, delete `&channel_binding=require` from the URL.
4. Create the tables and demo data:
   ```
   npm run setup
   ```
   You should see `Tables ready.` and `Seeded demo user (...)`. Check them in Neon's **Tables** page.
5. `npm run dev`, open http://localhost:3000, click **Try Demo Account**.

**Key idea: environment variables.** Secrets (database URL, auth secret) live in `.env.local`, which is git-ignored so they never reach GitHub. Production gets the same names from Vercel's settings.

**Files:** `.env.example` (template), `src/db/index.ts` (reads `DATABASE_URL`).

**Check:** you can log in as the demo user and see "Website Launch" with 5 issues.

---

### Phase 3: Drizzle ORM (talking to the database in TypeScript)

**Stack part:** Drizzle ORM → PostgreSQL.

**What it is:** you describe tables in TypeScript (`schema.ts`), and write queries that look like SQL but are type-checked (`queries.ts`). A typo in a column name fails at compile time, not in production.

**Read in this order:**
1. `src/db/schema.ts`: tables, the foreign keys (`references(...)`), indexes, enums.
2. `src/db/init.ts`: the actual `CREATE TABLE` SQL (what Postgres really sees). Compare it to `schema.ts` line by line.
3. `src/db/queries.ts`: every read and write. **Notice the ownership rule:** every write includes `WHERE ... project owned by this user`.
4. `src/db/client.ts` and `index.ts`: how the connection is made.

**Key ideas to explain in an interview:**
- *Why an index on `(project_id, status)`?* The board asks "all issues for this project", and the index makes that lookup fast without scanning the table.
- *Why is the ownership check inside the SQL?* One statement does check + change, so there's no gap between "are you allowed?" and "do it". A forged id matches 0 rows.
- *Why `.returning()`?* Postgres sends back the rows it changed. Empty list = nothing matched = "not found or not yours".

**Check:** `npm test` (the `queries.test.ts` tests run real SQL against an in-memory Postgres).

**Blank-file check:** rewrite `setIssueStatus` in `queries.ts` from memory, keeping the ownership subquery.

---

### Phase 4: Better Auth (logging in)

**Stack part:** Better Auth (stores users/sessions in Postgres through Drizzle).

**What it is:** handles sign up, password hashing, login, and the session cookie so you never write security code yourself.

**Trace what happens on "Try Demo Account":**
1. `src/components/login-form.tsx` calls `authClient.signIn.email(...)` (`src/lib/auth-client.ts`).
2. That POSTs to `/api/auth/sign-in/email`, handled by `src/app/api/auth/[...all]/route.ts`.
3. Better Auth (`src/lib/auth-config.ts`) checks the hashed password, inserts a row in the `session` table, and sets a cookie.
4. On the next request, `getSession()` in `src/lib/session.ts` reads the cookie and finds the user.
5. `requireUserId()` returns the user's id, or redirects to `/login` if there's no session.

**Files:** `src/lib/auth-config.ts`, `auth.ts`, `auth-client.ts`, `session.ts`, `demo.ts`, `src/db/auth-schema.ts` (the 4 tables Better Auth needs), `src/components/login-form.tsx`, `sign-out-button.tsx`.

**Key idea:** `session.ts` is the ONLY file that knows how login works. Everything else just asks "who is this?".

**Check:** `npm test` (the `auth.test.ts` tests sign up, sign in, and wrong passwords). In the browser: sign out, then visit `/`. You should land on `/login`.

**Blank-file check:** rewrite `requireUserId` in `session.ts`.

---

### Phase 5: Zod + Server Actions (the safe backend)

**Stack part:** Zod (validation) + Next.js Server Actions (the backend functions).

**What it is:** a Server Action is a function that runs on the server but is called from a React component like a normal function. Zod describes what valid input looks like. **Never trust the browser:** anyone can send a hand-made request.

**The pattern every action follows (memorize it):**
```
1. VALIDATE   Zod schema .safeParse(input)     → bad input returns an error
2. AUTHENTICATE  requireUserId()               → logged out redirects to /login
3. DO THE WORK   a function from queries.ts    → also checks ownership
4. REVALIDATE   revalidatePath(...) + return a Result
```

**Files:** `src/validation/schemas.ts` (Zod), `src/actions/projects.ts` and `issues.ts` (the actions), `src/lib/result.ts` (typed success/error return values instead of throwing).

**Check:** `npm test` (`schemas.test.ts`). In the browser: try to add an issue with an empty title and read the error.

**Blank-file check:** rewrite `updateIssueStatus` in `actions/issues.ts`: Zod parse → auth → `setIssueStatus` → `revalidatePath`.

---

### Phase 6: React UI + optimistic updates

**Stack part:** React (`useOptimistic`, `useActionState`, `useTransition`) calling Next.js Server Actions.

**What it is:** the board, forms and buttons. The key trick is the status dropdown.

**How the optimistic update works:**
1. You pick "In Progress". `applyOptimistic(...)` moves the card instantly (a temporary overlay on the real data).
2. In the same transition, `await updateIssueStatus(...)` does the real work on the server.
3. Success: the page refreshes with real data that matches what you already see.
4. Failure: nothing refreshes, React drops the overlay, and the card slides back. **No rollback code is written.**

Try it: put `SIMULATE_STATUS_FAILURE=1` in `.env.local`, restart `npm run dev`, change a status, and watch it snap back after 1 second.

**Files:** `src/components/board.tsx` (the optimistic logic), `issue-card.tsx`, `new-issue-form.tsx`, `new-project-form.tsx`, `delete-project-button.tsx`, `src/lib/issues.ts` (pure helper functions).

**Check:** `npm test` (`issues.test.ts`), then use the app.

**Blank-file check:** rewrite `groupByStatus` and `applyStatusChange` in `lib/issues.ts`.

---

### Phase 7: Vitest (proving it works)

**Stack part:** Vitest.

**Files:** `tests/*.test.ts`, `tests/helpers.ts` (makes a fresh in-memory Postgres for each test using PGlite, so tests need no database or internet), `vitest.config.ts`.

**What each test file protects:**
| File | Protects |
|---|---|
| `schemas.test.ts` | Zod rejects bad input |
| `issues.test.ts` | board grouping and the optimistic reducer |
| `queries.test.ts` | real SQL, **ownership guard**, cascade delete |
| `auth.test.ts` | signup, login, wrong password, short password |

**Try this:** in `queries.ts`, delete the `inArray(...)` ownership line from `setIssueStatus`, run `npm test`, and watch the auth-guard test fail. Then put it back. This is how you learn what a test is for.

**Check:** `npm test` shows 17 passing.

---

### Phase 8: GitHub Actions (automatic checks)

**Stack part:** GitHub Actions.

**What it is:** `.github/workflows/ci.yml` tells GitHub to run type-check, lint, tests and build on every push. A green check on your repo shows recruiters it stays healthy.

**Do this:**
1. Create an empty repo on github.com named `docket` (no README).
2. In the project folder in the VS Code terminal:
   ```
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/docket.git
   git push -u origin main
   ```
3. On GitHub open the **Actions** tab and wait for the green check.

(`.env.local` is in `.gitignore`, so your secrets are not uploaded. Check that it does NOT appear on GitHub.)

CI needs no secrets or database because the tests use in-memory Postgres.

---

### Phase 9: Vercel (going live)

**Stack part:** Vercel (+ Neon, already set up).

1. Go to vercel.com, sign in with GitHub, **Add New → Project**, and import `docket`.
2. Before deploying, add these **Environment Variables**:
   | Name | Value |
   |---|---|
   | `DATABASE_URL` | your Neon pooled connection string |
   | `BETTER_AUTH_SECRET` | a long random string (make a NEW one for production) |
   | `BETTER_AUTH_URL` | leave blank for now |
3. Deploy. Vercel gives you a URL like `https://docket-abc.vercel.app`.
4. Set `BETTER_AUTH_URL` to that URL, then **Redeploy**.
5. Open the URL, click **Try Demo Account**. (The tables and demo user already exist in Neon from Phase 2, since dev and production share the database. Later you can make a separate Neon "branch" for production.)
6. Put the live URL and the demo login (`demo@example.com` / `password123`) at the top of your README.

**Note:** the demo account is shared by every visitor. Re-run `npm run db:seed` now and then to reset it.

---

### Phase 10: Make it yours (what turns this into your project)

Do these without help, in this order each time: **schema → init.ts SQL → queries → Zod schema → action → UI → test.**

1. Add a **due date** to issues.
2. Add **filter by priority** on the board.
3. Add an **"Archived"** status (change `constants.ts` first and let TypeScript errors list everything else to update; remember the Postgres enum in `init.ts`).
4. Per-visitor demo accounts (the demo button creates a fresh throwaway account with sample data).
5. Stretch: GitHub login, or password reset.

---

## 4. The three flows to explain out loud

**Log in:** `login-form.tsx` → Better Auth client → `/api/auth/sign-in/email` → Better Auth checks the hashed password → `session` row + cookie → every later request: `session.ts` reads the cookie.

**Create an issue:** `new-issue-form.tsx` (`useActionState`) → Server Action `createIssue` → Zod `createIssueSchema` → `requireUserId()` → `queries.createIssue` (checks the project is yours) → INSERT into Postgres → `revalidatePath` → fresh page.

**Change status:** dropdown `onChange` → `Board.handleStatusChange` → instant `applyOptimistic` → Server Action `updateIssueStatus` → Zod → auth → one `UPDATE ... WHERE id = ? AND project IN (my projects) RETURNING id` → `revalidatePath` → real data replaces the overlay (or snaps back on failure).

---

## 5. File map

| File | Stack part | Job |
|---|---|---|
| `src/lib/constants.ts` | TypeScript | Allowed statuses/priorities, one source of truth |
| `src/db/schema.ts`, `auth-schema.ts` | Drizzle + Postgres | Tables, keys, indexes |
| `src/db/init.ts` | Postgres | The CREATE TABLE SQL |
| `src/db/client.ts`, `index.ts` | Drizzle + Neon | Database connection |
| `src/db/queries.ts` | Drizzle | Every read/write, with ownership checks |
| `src/db/seed.ts` | Drizzle + Better Auth | Demo user and data |
| `src/validation/schemas.ts` | Zod | What valid input is |
| `src/lib/result.ts` | Next.js + Zod | Typed success/error values |
| `src/lib/auth-config.ts`, `auth.ts`, `auth-client.ts` | Better Auth | Login setup |
| `src/lib/session.ts` | Better Auth | "Who is this user?" |
| `src/actions/*.ts` | Next.js Server Actions | The backend functions |
| `src/lib/issues.ts` | React (as plain TS) | Board grouping, optimistic reducer |
| `src/app/**` | Next.js App Router | Pages and the auth API route |
| `src/components/*.tsx` | React | Interactive UI |
| `tests/*` | Vitest | Safety net |
| `.github/workflows/ci.yml` | GitHub Actions | Automatic checks |

---

## 6. Commands cheat sheet

| Command | What it does |
|---|---|
| `npm install` | Install dependencies (do once, and after pulling changes) |
| `npm run setup` | Create tables + demo data in the database from `.env.local` |
| `npm run dev` | Start the app at http://localhost:3000 |
| `npm test` | Run Vitest |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run build` | Production build (what Vercel runs) |

## 7. Troubleshooting

- **`getaddrinfo ENOTFOUND set-DATABASE_URL-in-env-local`**: `.env.local` is missing or `DATABASE_URL` isn't set. Restart `npm run dev` after creating it.
- **`.env.local` not found when running `npm run setup`**: the file must be in the same folder as `package.json`.
- **Connection error mentioning `channel_binding`**: delete `&channel_binding=require` from your URL.
- **`relation "projects" does not exist`**: run `npm run setup`.
- **PowerShell "running scripts is disabled"**: run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.
- **"Base URL is not set" warning**: harmless locally; set `BETTER_AUTH_URL` in `.env.local` to hide it.
- **Login works locally but not on Vercel**: check `BETTER_AUTH_URL` matches your Vercel URL exactly, then redeploy.

## 8. Resume bullets (use only what you've actually done)

- Built a full-stack issue tracker with Next.js 16, TypeScript (strict), PostgreSQL (Neon) and Drizzle ORM; deployed on Vercel.
- Implemented email/password authentication with Better Auth (hashed passwords, cookie sessions) and a one-click demo account.
- Implemented optimistic UI updates with React's `useOptimistic`, with automatic rollback when the server rejects a change.
- Enforced per-user data ownership inside SQL queries and covered it with integration tests against an in-memory Postgres.
- Validated all server input with Zod; set up GitHub Actions CI (typecheck, lint, tests, build).

**Questions to be ready for:** Why Server Actions instead of REST routes? What does the composite index do? Why is ownership checked in the query? What happens when two people edit the same issue (last write wins; a version column would fix it)? Why Zod when the form already limits choices?

**Be honest that you built this with AI help**, then explain the parts you rebuilt and the features you added.
