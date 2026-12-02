// Through the route: the Admin page's action admits only an Admin. The
// module's tests prove `decideVendor` decides; these prove the route asks
// who is signed in before it lets anyone decide.
import { describe, expect, it, vi } from "vitest";
import { db } from "~/db/client.server";
import { vendors } from "~/db/schema";
import { demoCustomer, demoVendors } from "~/modules/demo/accounts";
import { listPendingVendors } from "~/modules/vendors";
import { action } from "~/routes/admin";
import { callRoute, seededDatabase, thrownBy } from "~/test-support/routes";

// Vitest hoists this above the imports: the route runs on this file's own database.
vi.mock("~/db/client.server", () => import("~/test-support/client.server"));

async function approvals() {
  return db
    .select({ id: vendors.id, approvalStatus: vendors.approvalStatus })
    .from(vendors)
    .orderBy(vendors.id);
}

/** Posts the Admin page's form, approving the seeded pending Vendor (the bakery). */
async function approveThePendingVendor(as: string | null) {
  await seededDatabase();
  const [pending] = await listPendingVendors(db);
  if (!pending) throw new Error("the seed has no pending Vendor");
  return callRoute(action, {
    path: "/admin",
    as,
    form: { vendorId: String(pending.id), decision: "approved" },
  });
}

describe("the Admin page's action", () => {
  it.each([
    ["a Customer", demoCustomer.email],
    ["a Vendor", demoVendors.karoo.email],
  ])("refuses %s with a 403, and no Vendor's approval changes", async (_, email) => {
    await seededDatabase();
    const before = await approvals();

    const refused = await thrownBy(approveThePendingVendor(email));

    expect(refused.status).toBe(403);
    expect(await approvals()).toEqual(before);
    expect(before.some((vendor) => vendor.approvalStatus === "pending")).toBe(true);
  });

  it("sends a signed-out visitor to sign in, and no Vendor's approval changes", async () => {
    await seededDatabase();
    const before = await approvals();

    const redirected = await thrownBy(approveThePendingVendor(null));

    expect(redirected.status).toBe(302);
    expect(redirected.headers.get("Location")).toBe("/sign-in");
    expect(await approvals()).toEqual(before);
  });
});
