import { afterEach, describe, expect, it } from "vitest";
import { signUpVendor } from "~/modules/accounts";
import { openInbox } from "~/modules/notifications";
import type { MarketplaceDatabase } from "~/db/database";
import { decideVendor, findVendor } from "../index";
import { freshFileDatabase } from "./database";

let remove = () => {};
afterEach(() => remove());

/** A database in a file, like the app's, where two saves at once really clash. */
async function fileDatabase(): Promise<MarketplaceDatabase> {
  const fresh = await freshFileDatabase();
  remove = fresh.remove;
  return fresh.database;
}

async function pendingVendor(database: MarketplaceDatabase) {
  const result = await signUpVendor(database, {
    email: "karoo-farm@example.test",
    password: "vendor-password",
    businessName: "Karoo Farm",
    description: "Karoo Farm description",
  });
  if (!result.ok || result.account.kind !== "vendor") throw new Error("sign-up failed");
  return { vendorId: result.account.vendorId, accountId: result.account.id };
}

describe("two Admins deciding the same pending Vendor at once", () => {
  it("one decision stands, and the other gets the usual refusal, not a database-busy error", async () => {
    const database = await fileDatabase();
    const { vendorId, accountId } = await pendingVendor(database);

    const results = await Promise.all([
      decideVendor(database, { vendorId, decision: "approved" }),
      decideVendor(database, { vendorId, decision: "rejected" }),
    ]);

    expect(results).toEqual([{ ok: true }, { ok: false, error: "already-decided" }]);
    expect(await findVendor(database, vendorId)).toEqual(
      expect.objectContaining({ approvalStatus: "approved" }),
    );
    expect(await openInbox(database, accountId)).toHaveLength(1);
  });

  it("holds for several clashing decisions at once", async () => {
    const database = await fileDatabase();
    const { vendorId } = await pendingVendor(database);

    const results = await Promise.all(
      (["approved", "rejected", "approved", "rejected"] as const).map((decision) =>
        decideVendor(database, { vendorId, decision }),
      ),
    );

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.filter((result) => !result.ok)).toEqual(
      Array.from({ length: 3 }, () => ({ ok: false, error: "already-decided" })),
    );
  });
});
