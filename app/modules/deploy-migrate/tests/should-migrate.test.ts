import { describe, expect, it } from "vitest";
import { shouldMigrate } from "../index";

const turso = "libsql://demo.turso.io";

describe("shouldMigrate", () => {
  it("migrates a Vercel production deploy with a Turso database", () => {
    expect(shouldMigrate({ VERCEL_ENV: "production", TURSO_DATABASE_URL: turso })).toBe(true);
  });

  it.each([
    ["a preview deploy with Turso", { VERCEL_ENV: "preview", TURSO_DATABASE_URL: turso }],
    ["a development build with Turso", { VERCEL_ENV: "development", TURSO_DATABASE_URL: turso }],
    ["a production deploy without Turso", { VERCEL_ENV: "production" }],
    [
      "a production deploy with an empty Turso URL",
      { VERCEL_ENV: "production", TURSO_DATABASE_URL: "" },
    ],
    ["a local build or CI, with Turso set", { TURSO_DATABASE_URL: turso }],
    ["a local build or CI", {}],
  ])("never migrates %s", (_case, env) => {
    expect(shouldMigrate(env)).toBe(false);
  });
});
