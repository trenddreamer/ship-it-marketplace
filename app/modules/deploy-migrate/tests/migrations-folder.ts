// Fixtures: copies of the real migrations folder, cut short or with one
// migration added, for the tests to migrate and scan.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const migrationsFolder = "app/db/migrations";

type Journal = { entries: { idx: number; when: number; tag: string; breakpoints: boolean }[] };

/** The real migrations folder's journal. */
export function journal(): Journal {
  return JSON.parse(
    readFileSync(join(migrationsFolder, "meta", "_journal.json"), "utf8"),
  ) as Journal;
}

function copyWithJournal(entries: Journal["entries"]) {
  const folder = mkdtempSync(join(tmpdir(), "deploy-migrate-test-"));
  cpSync(migrationsFolder, folder, { recursive: true });
  writeFileSync(join(folder, "meta", "_journal.json"), JSON.stringify({ ...journal(), entries }));
  return folder;
}

/** A copy of the real migrations, with journal entries after `lastTag` removed. */
export function migrationsUpTo(lastTag: string): string {
  const { entries } = journal();
  return copyWithJournal(entries.slice(0, entries.findIndex((entry) => entry.tag === lastTag) + 1));
}

/** A copy of the real migrations, plus a new last migration `tag` with this SQL. */
export function withNewMigration(tag: string, statements: string): string {
  const { entries } = journal();
  const last = entries.at(-1)!;
  const folder = copyWithJournal([
    ...entries,
    { ...last, idx: last.idx + 1, when: last.when + 1000, tag },
  ]);
  writeFileSync(join(folder, `${tag}.sql`), statements);
  return folder;
}
