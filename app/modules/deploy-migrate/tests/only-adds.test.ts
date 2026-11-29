import { copyFileSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { destructiveStatements } from "../index";

const migrationsFolder = "app/db/migrations";

/** A copy of the real migrations, plus one new migration. */
function withNewMigration(sql: string) {
  const folder = mkdtempSync(join(tmpdir(), "only-adds-"));
  for (const file of readdirSync(migrationsFolder).filter((name) => name.endsWith(".sql"))) {
    copyFileSync(join(migrationsFolder, file), join(folder, file));
  }
  writeFileSync(join(folder, "0013_new.sql"), sql);
  return folder;
}

describe("migrations only add", () => {
  it("passes on the migrations in the repo", () => {
    expect(destructiveStatements(migrationsFolder)).toEqual([]);
  });

  it("allows the migrations that were on main before the rule, by name", () => {
    const folder = mkdtempSync(join(tmpdir(), "only-adds-"));
    writeFileSync(join(folder, "0010_classy_hitman.sql"), "DROP TABLE `vendors`;");
    writeFileSync(join(folder, "0010_classy_hitman_again.sql"), "DROP TABLE `vendors`;");
    expect(destructiveStatements(folder)).toEqual([
      { file: "0010_classy_hitman_again.sql", line: 1, text: "DROP TABLE `vendors`;" },
    ]);
  });

  it("fails on a new migration that drops a table, naming the file and line", () => {
    const folder = withNewMigration(
      "ALTER TABLE `vendors` ADD `story` text;--> statement-breakpoint\nDROP TABLE `feedback`;",
    );
    expect(destructiveStatements(folder)).toEqual([
      { file: "0013_new.sql", line: 2, text: "DROP TABLE `feedback`;" },
    ]);
  });

  it.each([
    ["drops a column", "ALTER TABLE `vendors` DROP COLUMN `delivers`;"],
    ["drops an index", "drop index `collection_points_vendor_id_idx`;"],
    ["renames a column", "ALTER TABLE `vendors` RENAME COLUMN `name` TO `title`;"],
    ["rebuilds a table", "CREATE TABLE `__new_vendors` (`id` integer PRIMARY KEY);"],
  ])("fails on a new migration that %s", (_case, sql) => {
    const found = destructiveStatements(withNewMigration(sql));
    expect(found).toEqual([{ file: "0013_new.sql", line: 1, text: sql }]);
  });

  it("passes on a new migration that only adds", () => {
    const folder = withNewMigration(
      "CREATE TABLE `towns` (`id` integer PRIMARY KEY, `name` text NOT NULL);--> statement-breakpoint\nCREATE INDEX `towns_name_idx` ON `towns` (`name`);",
    );
    expect(destructiveStatements(folder)).toEqual([]);
  });

  it("ignores files that aren't SQL", () => {
    const folder = withNewMigration("SELECT 1;");
    writeFileSync(join(folder, "notes.md"), "DROP TABLE everything");
    expect(destructiveStatements(folder)).toEqual([]);
  });
});
