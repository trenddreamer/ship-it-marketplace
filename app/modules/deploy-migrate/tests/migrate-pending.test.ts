import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { describe, expect, it, vi } from "vitest";
import * as schema from "~/db/schema";
import { migratePending } from "../index";

const migrationsFolder = "app/db/migrations";

function emptyDatabase() {
  return drizzle({ client: createClient({ url: ":memory:" }), schema });
}

/** The real migrations folder's journal, as JSON. */
function journal() {
  return JSON.parse(readFileSync(join(migrationsFolder, "meta", "_journal.json"), "utf8")) as {
    entries: { idx: number; when: number; tag: string; breakpoints: boolean }[];
  };
}

/** A copy of the real migrations, with journal entries after `lastTag` removed. */
function migrationsUpTo(lastTag: string) {
  const folder = mkdtempSync(join(tmpdir(), "migrate-pending-"));
  cpSync(migrationsFolder, folder, { recursive: true });
  const all = journal();
  const end = all.entries.findIndex((entry) => entry.tag === lastTag);
  writeFileSync(
    join(folder, "meta", "_journal.json"),
    JSON.stringify({ ...all, entries: all.entries.slice(0, end + 1) }),
  );
  return folder;
}

/** A copy of the real migrations, plus a new last migration with this SQL. */
function withNewMigration(tag: string, statements: string) {
  const folder = mkdtempSync(join(tmpdir(), "migrate-pending-"));
  cpSync(migrationsFolder, folder, { recursive: true });
  const all = journal();
  const last = all.entries.at(-1)!;
  const entry = { ...last, idx: last.idx + 1, when: last.when + 1000, tag };
  writeFileSync(join(folder, `${tag}.sql`), statements);
  writeFileSync(
    join(folder, "meta", "_journal.json"),
    JSON.stringify({ ...all, entries: [...all.entries, entry] }),
  );
  return folder;
}

async function columns(database: ReturnType<typeof emptyDatabase>, table: string) {
  const rows = await database.values<[number, string]>(sql.raw(`PRAGMA table_info(${table})`));
  return rows.map((row) => row[1]);
}

describe("migratePending", () => {
  it("applies every migration to an empty database, naming each", async () => {
    const database = emptyDatabase();
    const log = vi.fn<(message: string) => void>();
    const tags = journal().entries.map((entry) => entry.tag);

    expect(await migratePending(database, migrationsFolder, log)).toEqual(tags);
    expect(log).toHaveBeenCalledWith(`Pending migrations: ${tags.join(", ")}.`);
    expect(log).toHaveBeenCalledWith("Applied 0012_tired_vengeance.");
    expect(await columns(database, "vendors")).toContain("delivers");
  });

  it("applies only what is pending, as the demo's database at 0010 needs 0011 and 0012", async () => {
    const database = emptyDatabase();
    await migrate(database, { migrationsFolder: migrationsUpTo("0010_classy_hitman") });
    const log = vi.fn<(message: string) => void>();
    const tags = journal().entries.map((entry) => entry.tag);
    const pending = tags.slice(tags.indexOf("0010_classy_hitman") + 1);

    expect(pending.slice(0, 2)).toEqual(["0011_worried_golden_guardian", "0012_tired_vengeance"]);
    expect(await migratePending(database, migrationsFolder, log)).toEqual(pending);
    expect(log).toHaveBeenCalledWith(`Pending migrations: ${pending.join(", ")}.`);
    expect(await columns(database, "delivery_addresses")).toContain("town");
    expect(await columns(database, "collection_points")).toContain("place");
  });

  it("records what it applies the way npm run db:migrate does", async () => {
    const ours = emptyDatabase();
    const theirs = emptyDatabase();
    await migratePending(ours, migrationsFolder, () => {});
    await migrate(theirs, { migrationsFolder });

    const recorded = sql`SELECT hash, created_at FROM __drizzle_migrations ORDER BY created_at`;
    expect(await ours.values(recorded)).toEqual(await theirs.values(recorded));
  });

  it("changes nothing when nothing is pending", async () => {
    const database = emptyDatabase();
    await migrate(database, { migrationsFolder });
    const log = vi.fn<(message: string) => void>();

    expect(await migratePending(database, migrationsFolder, log)).toEqual([]);
    expect(log.mock.calls).toEqual([["No pending migrations."]]);
    const count = await database.values<[number]>(sql`SELECT COUNT(*) FROM __drizzle_migrations`);
    expect(count[0]![0]).toBe(journal().entries.length);
  });

  it("fails naming the migration that failed, keeping the ones before it", async () => {
    const database = emptyDatabase();
    await migrate(database, { migrationsFolder: migrationsUpTo("0011_worried_golden_guardian") });
    const folder = withNewMigration("0013_broken", "ALTER TABLE `no_such_table` ADD `x` text;");
    const log = vi.fn<(message: string) => void>();

    await expect(migratePending(database, folder, log)).rejects.toThrow(
      /^Migration 0013_broken failed: .*no_such_table/,
    );
    expect(log).toHaveBeenCalledWith("Applied 0012_tired_vengeance.");
    expect(log).not.toHaveBeenCalledWith("Applied 0013_broken.");
    expect(await columns(database, "vendors")).toContain("delivers");
  });
});
