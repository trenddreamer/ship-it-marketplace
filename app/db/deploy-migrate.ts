// Runs before `react-router build` on every Vercel build: package.json's
// `vercel-build` script, which Vercel's React Router preset prefers to
// `build` when the project sets no build command (this one sets none).
//
// PRODUCTION DEPLOYS MIGRATE THE DEMO'S DATABASE. When VERCEL_ENV is
// `production` and TURSO_DATABASE_URL is set, this applies every pending
// migration to Turso before the new build serves. A failed migration fails
// the build, naming it, so Vercel keeps serving the last good deploy.
// Anywhere else (preview deploys, local builds, CI, the Factory's runs) it
// does nothing, and never opens a database.
//
// So migrations must only add: new tables, new columns, new indexes. They run
// against live data with no review in between, and nothing rolls them back.
// The test in app/modules/deploy-migrate/tests/only-adds.test.ts fails on a
// new migration that drops, renames or rebuilds a table.
import { migratePending, shouldMigrate } from "~/modules/deploy-migrate";

if (!shouldMigrate(process.env)) {
  console.log("Not a production deploy with Turso: no migrations to run.");
} else {
  const { databaseLocation, db } = await import("./client.server");
  console.log(`Migrating ${databaseLocation}.`);
  try {
    await migratePending(db, "app/db/migrations", console.log);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
