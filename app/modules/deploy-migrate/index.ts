// Entry point: migrating the demo's database on a production deploy. When a
// build migrates (`shouldMigrate`), applying the pending migrations so a
// failure names its migration (`migratePending`), and the check that keeps
// every new migration to adding (`destructiveStatements`). The script that
// runs it on Vercel is `app/db/deploy-migrate.ts`.
export { shouldMigrate, type DeployEnvironment } from "./lib/should-migrate";
export { migratePending } from "./lib/migrate-pending";
export {
  destructiveStatements,
  migrationsBeforeTheRule,
  type DestructiveStatement,
} from "./lib/only-adds";
