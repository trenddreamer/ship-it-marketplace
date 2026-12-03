// Every write transaction in the Marketplace goes through `writeTransaction`.
// libSQL opens a transaction with BEGIN IMMEDIATE, so two clashing saves on
// one database can't both start: the second gets SQLITE_BUSY at BEGIN. A busy
// timeout doesn't help, because the native busy handler blocks Node's event
// loop, so the transaction holding the lock can't commit while the other one
// waits. Instead, a busy BEGIN is retried here, asynchronously, with a short
// backoff. Nothing has run yet when BEGIN fails, so the retry is safe, and the
// second save then checks its rule and gets the module's usual refusal.
import type { MarketplaceDatabase } from "~/db/database";

/** The `tx` that `database.transaction` hands its callback. */
type Transaction = Parameters<Parameters<MarketplaceDatabase["transaction"]>[0]>[0];

/** How many times BEGIN is tried before a busy database is reported as an error. */
const beginAttempts = 5;

/** The wait before the first retry; it doubles each time (25, 50, 100, 200 ms). */
const firstBackoffMs = 25;

/**
 * Runs `run` in a write transaction on `database`. When BEGIN finds the
 * database busy, it waits and tries again, up to `beginAttempts` times; then
 * the error is thrown as before. An error once `run` has started is never
 * retried: it rolls back and is thrown, as with `database.transaction`.
 */
export async function writeTransaction<T>(
  database: MarketplaceDatabase,
  run: (tx: Transaction) => Promise<T>,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    let started = false;
    try {
      return await database.transaction((tx) => {
        started = true;
        return run(tx);
      });
    } catch (error) {
      if (started || !isBusy(error) || attempt >= beginAttempts) throw error;
      await wait(firstBackoffMs * 2 ** (attempt - 1));
    }
  }
}

function isBusy(error: unknown): boolean {
  for (let cause = error; cause instanceof Error; cause = cause.cause) {
    if ("code" in cause && cause.code === "SQLITE_BUSY") return true;
  }
  return false;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
