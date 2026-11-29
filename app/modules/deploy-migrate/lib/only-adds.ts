import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** A statement in a migration that could destroy live data. */
export type DestructiveStatement = { file: string; line: number; text: string };

/**
 * What a migration may not do, because production deploys run it against the
 * demo's live data with no review in between: drop, rename, or rebuild a
 * table the way drizzle does for SQLite (copying it into `__new_<table>`).
 */
const destructive = /\bDROP\b|\bRENAME\b|__new_/i;

/**
 * Every line in a `.sql` migration in `migrationsFolder` that drops, renames
 * or rebuilds, except in the migrations named in `allowed`, which were
 * already on `main` before the rule.
 */
export function destructiveStatements(
  migrationsFolder: string,
  allowed: readonly string[],
): DestructiveStatement[] {
  const files = readdirSync(migrationsFolder).filter(
    (file) => file.endsWith(".sql") && !allowed.includes(file.slice(0, -".sql".length)),
  );
  return files.flatMap((file) =>
    readFileSync(join(migrationsFolder, file), "utf8")
      .split("\n")
      .flatMap((text, index) =>
        destructive.test(text) ? [{ file, line: index + 1, text: text.trim() }] : [],
      ),
  );
}

/**
 * The migrations on `main` before production deploys started migrating the
 * demo's database. Some of them drop or rebuild tables; they ran before the
 * demo held live data. Never add to this list.
 */
export const migrationsBeforeTheRule = [
  "0000_slim_trauma",
  "0001_overconfident_rumiko_fujikawa",
  "0002_optimal_norman_osborn",
  "0003_dapper_iron_monger",
  "0004_odd_veda",
  "0005_careful_ben_urich",
  "0006_empty_typhoid_mary",
  "0007_moaning_alice",
  "0008_crazy_pestilence",
  "0009_neat_fabian_cortez",
  "0010_classy_hitman",
  "0011_worried_golden_guardian",
  "0012_tired_vengeance",
] as const;
