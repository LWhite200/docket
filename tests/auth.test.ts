// Tests that signup/login really work against a throwaway in-memory Postgres.
// STACK: Vitest testing Better Auth.

import { beforeEach, describe, expect, it } from "vitest";
import { createAuth } from "@/lib/auth-config";
import { createTestDb } from "./helpers";

let auth: ReturnType<typeof createAuth>;

beforeEach(async () => {
  auth = createAuth(await createTestDb());
});

describe("email + password auth", () => {
  it("lets a new user sign up and then sign in", async () => {
    await auth.api.signUpEmail({ body: { name: "Ada", email: "ada@example.com", password: "correct-horse-1" } });
    const result = await auth.api.signInEmail({ body: { email: "ada@example.com", password: "correct-horse-1" } });
    expect(result.user.email).toBe("ada@example.com");
    expect(result.token).toBeTruthy();
  });

  it("rejects a wrong password", async () => {
    await auth.api.signUpEmail({ body: { name: "Ada", email: "ada@example.com", password: "correct-horse-1" } });
    await expect(
      auth.api.signInEmail({ body: { email: "ada@example.com", password: "wrong-password-1" } }),
    ).rejects.toThrow();
  });

  it("rejects a password shorter than 8 characters", async () => {
    await expect(
      auth.api.signUpEmail({ body: { name: "Ada", email: "ada@example.com", password: "short" } }),
    ).rejects.toThrow();
  });
});
