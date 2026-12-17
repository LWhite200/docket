# Docket

A small issue tracker: log in, create projects, add issues, and move them across a Todo / In Progress / Done board with instant (optimistic) updates. Each user only sees their own data.

**Stack:** Next.js 16 (App Router, TypeScript strict) · PostgreSQL on Neon · Drizzle ORM · Better Auth · Zod · Vitest · GitHub Actions · Vercel

```
Browser (React) → Next.js Server Action → Auth check + Zod validation → Drizzle query → Neon PostgreSQL
```

**Live demo:** _add your Vercel URL here_ (click **Try Demo Account**, or log in as `demo@example.com` / `password123`)

## Run it locally

1. Create a free Neon Postgres database and copy `.env.example` to `.env.local`, then fill it in (details in the guide).
2. Then:

```bash
npm install
npm run setup     # creates tables + demo account in your database
npm run dev       # http://localhost:3000
```

Other commands: `npm test` · `npm run typecheck` · `npm run lint` · `npm run build`

## Learn / rebuild it

Start with **[docs/BUILD-GUIDE.md](docs/BUILD-GUIDE.md)**: status of every stack part, the build phases, the three main flows, a file map, and troubleshooting. Every source file begins with a `// JOB:` and `// STACK:` comment.

## What's inside

- **Auth:** email + password with Better Auth; per-user data enforced inside the SQL queries.
- **Optimistic UI:** status changes appear instantly and roll back if the server rejects them.
- **Safety:** all server input validated with Zod; Postgres foreign keys, indexes and enums.
- **Tests:** 17 Vitest tests against an in-memory Postgres (PGlite), no database needed in CI.
- **CI:** GitHub Actions runs typecheck, lint, tests and build on every push.

## Known limits

No password reset or email verification, no drag-and-drop, last write wins on concurrent edits, and the demo account is shared by all visitors.
