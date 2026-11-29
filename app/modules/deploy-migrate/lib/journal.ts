import { readFileSync } from "node:fs";
import { join } from "node:path";

/** One migration in drizzle's `meta/_journal.json`. */
export type JournalEntry = { idx: number; when: number; tag: string; breakpoints: boolean };

export type Journal = { version: string; dialect: string; entries: JournalEntry[] };

export function readJournal(migrationsFolder: string): Journal {
  return JSON.parse(
    readFileSync(join(migrationsFolder, "meta", "_journal.json"), "utf8"),
  ) as Journal;
}
