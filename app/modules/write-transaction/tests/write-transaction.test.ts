import { afterEach, describe, expect, it, vi } from "vitest";
import type { MarketplaceDatabase } from "~/db/database";
import { writeTransaction } from "../index";

const busy = Object.assign(new Error("SQLITE_BUSY: database is locked"), { code: "SQLITE_BUSY" });

/**
 * A stand-in database whose BEGIN fails with each error in `beginErrors` in
 * turn, then opens. Records when each BEGIN was tried, in fake-timer ms.
 */
function databaseWhoseBeginFails(...beginErrors: Error[]) {
  const begins: number[] = [];
  const database = {
    transaction: async (run: (tx: unknown) => Promise<unknown>) => {
      begins.push(Date.now());
      const error = beginErrors.shift();
      if (error) throw error;
      return run("tx");
    },
  } as unknown as MarketplaceDatabase;
  return { database, begins };
}

afterEach(() => vi.useRealTimers());

describe("a write transaction", () => {
  it("runs once, in a transaction, and returns what it returns", async () => {
    const { database, begins } = databaseWhoseBeginFails();
    const run = vi.fn<(tx: unknown) => Promise<string>>(async (tx) => `ran in ${String(tx)}`);

    expect(await writeTransaction(database, run)).toBe("ran in tx");
    expect(begins).toHaveLength(1);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("waits its turn when BEGIN finds the database busy, backing off 25, 50, 100, 200 ms", async () => {
    vi.useFakeTimers({ now: 0 });
    const { database, begins } = databaseWhoseBeginFails(busy, busy, busy, busy);

    const saved = writeTransaction(database, async () => "saved");
    await vi.runAllTimersAsync();

    expect(await saved).toBe("saved");
    expect(begins).toEqual([0, 25, 75, 175, 375]);
  });

  it("gives up after 5 busy BEGINs, throwing the busy error as before", async () => {
    vi.useFakeTimers({ now: 0 });
    const { database, begins } = databaseWhoseBeginFails(busy, busy, busy, busy, busy, busy);
    const run = vi.fn<() => Promise<string>>(async () => "saved");

    const failed = writeTransaction(database, run).catch((error: unknown) => error);
    await vi.runAllTimersAsync();

    expect(await failed).toBe(busy);
    expect(begins).toHaveLength(5);
    expect(run).not.toHaveBeenCalled();
  });

  it("knows a busy database by an error's cause too", async () => {
    vi.useFakeTimers({ now: 0 });
    const wrapped = new Error("Failed query: begin", { cause: busy });
    const { database, begins } = databaseWhoseBeginFails(wrapped);

    const saved = writeTransaction(database, async () => "saved");
    await vi.runAllTimersAsync();

    expect(await saved).toBe("saved");
    expect(begins).toHaveLength(2);
  });

  it("doesn't retry any other error at BEGIN", async () => {
    const other = Object.assign(new Error("too many transactions"), {
      code: "TRANSACTION_ACTIVE",
    });
    const { database, begins } = databaseWhoseBeginFails(other);

    await expect(writeTransaction(database, async () => "saved")).rejects.toBe(other);
    expect(begins).toHaveLength(1);
  });

  it("doesn't retry once the transaction has started, even when busy", async () => {
    const { database, begins } = databaseWhoseBeginFails();
    const run = vi.fn<() => Promise<string>>(async () => {
      throw busy;
    });

    await expect(writeTransaction(database, run)).rejects.toBe(busy);
    expect(begins).toHaveLength(1);
    expect(run).toHaveBeenCalledTimes(1);
  });
});
