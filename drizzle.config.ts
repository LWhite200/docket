import { defineConfig } from "drizzle-kit";

// Config for the optional drizzle-kit CLI. We create tables with src/db/init.ts
// instead (works everywhere), so you can ignore this until you want to learn
// real migrations (`npx drizzle-kit generate`).
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
