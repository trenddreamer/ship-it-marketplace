// Through the route: a Vendor can stop selling only its own Products. The
// module's tests prove `stopSelling` refuses another Vendor's Product when
// it's handed the right Vendor; this proves the route hands it the
// signed-in Vendor, not one from the request.
import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { db } from "~/db/client.server";
import { accounts, products } from "~/db/schema";
import { demoVendors } from "~/modules/demo/accounts";
import { action } from "~/routes/vendor-products-stop";
import { callRoute, seededDatabase, thrownBy } from "~/test-support/routes";

// Vitest hoists this above the imports: the route runs on this file's own database.
vi.mock("~/db/client.server", () => import("~/test-support/client.server"));

/** The Vendor id of a seeded Vendor Account. */
async function vendorIdOf(email: string): Promise<number> {
  const [account] = await db
    .select({ vendorId: accounts.vendorId })
    .from(accounts)
    .where(eq(accounts.email, email));
  if (account?.vendorId == null) throw new Error(`${email} isn't a seeded Vendor`);
  return account.vendorId;
}

describe("stopping selling a Product, through the route", () => {
  it("refuses a Vendor stopping another Vendor's Product with a 404, and it stays on sale", async () => {
    await seededDatabase();
    const coffee = await vendorIdOf(demoVendors.coffee.email);
    const [theirs] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.vendorId, coffee));
    if (!theirs) throw new Error("the seed gives the coffee roaster no Product");
    const productId = String(theirs.id);

    const refused = await thrownBy(
      callRoute(action, {
        path: `/vendor/products/${productId}/stop`,
        as: demoVendors.karoo.email,
        params: { productId },
        form: { schedule: "" },
      }),
    );

    expect(refused.status).toBe(404);
    const [after] = await db
      .select({ stoppedOn: products.stoppedOn })
      .from(products)
      .where(eq(products.id, theirs.id));
    expect(after?.stoppedOn).toBeNull();
  });
});
