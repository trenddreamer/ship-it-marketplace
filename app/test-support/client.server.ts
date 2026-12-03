// For route tests: stands in for app/db/client.server.ts, the app's database,
// with a fresh in-memory one, migrated like the real one. A route test file
// swaps it in with one line, before its imports:
//
//   vi.mock("~/db/client.server", () => import("~/test-support/client.server"));
//
// Vitest loads each test file's modules afresh, so each file gets its own
// database. app/test-support/routes.ts seeds it and drives the routes.
import { freshDatabase } from "~/db/fresh-database";

export const db = await freshDatabase();

/** Where the database lives, for messages. */
export const databaseLocation = "The test database";

export type DB = typeof db;
