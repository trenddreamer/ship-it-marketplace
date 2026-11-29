import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { destructiveStatements } from "../index";
import { journal, migrationsFolder, withNewMigration } from "./migrations-folder";

describe("migrations only add", () => {
  it("passes on the migrations in the repo", () => {
    expect(destructiveStatements(migrationsFolder)).toEqual([]);
  });

  it("allows each of the migrations 0000 to 0012, on main before the rule", () => {
    const before = journal().entries.filter((entry) => entry.idx <= 12);
    expect(before.map((entry) => entry.tag).at(-1)).toBe("0012_tired_vengeance");
    const folder = mkdtempSync(join(tmpdir(), "only-adds-"));
    for (const { tag } of before) writeFileSync(join(folder, `${tag}.sql`), "DROP TABLE `x`;");
    expect(destructiveStatements(folder)).toEqual([]);
  });

  it("names the statement without the indentation around it", () => {
    const found = destructiveStatements(withNewMigration("0013_new", "  DROP TABLE `x`;  "));
    expect(found).toEqual([{ file: "0013_new.sql", line: 1, text: "DROP TABLE `x`;" }]);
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
      "0013_new",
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
    const found = destructiveStatements(withNewMigration("0013_new", sql));
    expect(found).toEqual([{ file: "0013_new.sql", line: 1, text: sql }]);
  });

  it("passes on a new migration that only adds", () => {
    const folder = withNewMigration(
      "0013_new",
      "CREATE TABLE `towns` (`id` integer PRIMARY KEY, `name` text NOT NULL);--> statement-breakpoint\nCREATE INDEX `towns_name_idx` ON `towns` (`name`);",
    );
    expect(destructiveStatements(folder)).toEqual([]);
  });

  it("ignores files that aren't SQL", () => {
    const folder = withNewMigration("0013_new", "SELECT 1;");
    writeFileSync(join(folder, "notes.md"), "DROP TABLE everything");
    expect(destructiveStatements(folder)).toEqual([]);
  });
});
