// For tests: a fresh libSQL Marketplace database, migrated like the real one.
// Each module's tests/database.ts adds its own domain helpers.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import type { MarketplaceDatabase } from "./database";
import * as schema from "./schema";

/** A fresh in-memory database: what almost every test wants. */
export async function freshDatabase(): Promise<MarketplaceDatabase> {
  return migrated(createClient({ url: ":memory:" }));
}

/**
 * A fresh database in a temporary file, like the app's. Use it to test two
 * saves that clash: in memory, a second transaction fails with
 * TRANSACTION_ACTIVE instead of waiting for the database as a file does.
 * `remove` closes it and deletes the file.
 */
export async function freshFileDatabase(): Promise<{
  database: MarketplaceDatabase;
  remove: () => void;
}> {
  const folder = mkdtempSync(join(tmpdir(), "marketplace-test-"));
  const client = createClient({ url: `file:${join(folder, "marketplace.db")}` });
  const database = await migrated(client);
  return {
    database,
    remove: () => {
      client.close();
      rmSync(folder, { recursive: true, force: true });
    },
  };
}

async function migrated(client: Client): Promise<MarketplaceDatabase> {
  const database = drizzle({ client, schema });
  await migrate(database, { migrationsFolder: "app/db/migrations" });
  return database;
}
