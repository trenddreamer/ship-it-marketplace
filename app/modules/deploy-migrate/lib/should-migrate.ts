/** The environment variables that decide whether a build migrates. */
export type DeployEnvironment = {
  VERCEL_ENV?: string;
  TURSO_DATABASE_URL?: string;
};

/**
 * Whether this build applies pending migrations: only a Vercel production
 * deploy with a Turso database. A preview deploy, a local build, CI and the
 * Factory's runs never migrate, and never touch a database.
 */
export function shouldMigrate(env: DeployEnvironment): boolean {
  return env.VERCEL_ENV === "production" && Boolean(env.TURSO_DATABASE_URL);
}
