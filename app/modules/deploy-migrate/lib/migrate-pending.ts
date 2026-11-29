import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/libsql/migrator";
import type { MarketplaceDatabase } from "~/db/database";
import { readJournal, type Journal, type JournalEntry } from "./journal";

/** When the last applied migration was generated, as drizzle records it; 0 if none. */
async function lastAppliedAt(db: MarketplaceDatabase): Promise<number> {
  const table = await db.values(
    sql`SELECT name FROM sqlite_master WHERE type = 'table' AND name = '__drizzle_migrations'`,
  );
  if (table.length === 0) return 0;
  const rows = await db.values<[number | string | null]>(
    sql`SELECT MAX(created_at) FROM __drizzle_migrations`,
  );
  return Number(rows[0]?.[0] ?? 0);
}

/**
 * A copy of the migrations folder whose journal ends at `upTo`, so drizzle's
 * migrator applies the pending migrations one at a time.
 */
function folderEndingAt(journal: Journal, upTo: number, migrationsFolder: string, into: string) {
  const entries = journal.entries.slice(0, upTo + 1);
  const folder = join(into, String(upTo));
  mkdirSync(join(folder, "meta"), { recursive: true });
  writeFileSync(join(folder, "meta", "_journal.json"), JSON.stringify({ ...journal, entries }));
  for (const entry of entries) {
    copyFileSync(join(migrationsFolder, `${entry.tag}.sql`), join(folder, `${entry.tag}.sql`));
  }
  return folder;
}

/**
 * Applies every pending migration in `migrationsFolder` to `db` with
 * drizzle's migrator, the same one `npm run db:migrate` uses, one migration
 * at a time so a failure names its migration. Logs what is pending and each
 * migration applied. Throws, naming the migration, when one fails; the ones
 * before it stay applied. Returns the tags it applied.
 */
export async function migratePending(
  db: MarketplaceDatabase,
  migrationsFolder: string,
  log: (message: string) => void,
): Promise<string[]> {
  const journal = readJournal(migrationsFolder);
  const appliedAt = await lastAppliedAt(db);
  const pending = journal.entries
    .map((entry, position) => ({ entry, position }))
    .filter(({ entry }) => entry.when > appliedAt);
  if (pending.length === 0) {
    log("No pending migrations.");
    return [];
  }
  log(`Pending migrations: ${pending.map(({ entry }) => entry.tag).join(", ")}.`);
  const workspace = mkdtempSync(join(tmpdir(), "deploy-migrate-"));
  const applied: string[] = [];
  try {
    for (const { entry, position } of pending) {
      await applyOne(db, entry, folderEndingAt(journal, position, migrationsFolder, workspace));
      applied.push(entry.tag);
      log(`Applied ${entry.tag}.`);
    }
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }
  return applied;
}

async function applyOne(db: MarketplaceDatabase, entry: JournalEntry, migrationsFolder: string) {
  try {
    await migrate(db, { migrationsFolder });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Migration ${entry.tag} failed: ${reason}`, { cause: error });
  }
}
