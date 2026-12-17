import { defineConfig } from "vitest/config";
import path from "node:path";

// Lets tests use the same "@/..." imports as the app.
export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
