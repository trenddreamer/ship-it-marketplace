// Through the route: the Vendor page's week ahead counts the signed-in
// Vendor's own Products, and a rejected Vendor gets none. The module's tests
// prove the counts for the Vendor it's handed; this proves the route hands it
// the signed-in one.
import { describe, expect, it, vi } from "vitest";
import { addDays } from "~/modules/calendar";
import { demoVendors } from "~/modules/demo/accounts";
import { loader } from "~/routes/vendor";
import { today } from "~/today.server";
import { callRoute } from "~/test-support/routes";

// Vitest hoists this above the imports: the route runs on this file's own database.
vi.mock("~/db/client.server", () => import("~/test-support/client.server"));

/** The week ahead the Vendor page shows `email`, as day → "Product: count" lines. */
async function weekAheadFor(email: string) {
  const page = await callRoute(loader, { path: "/vendor", as: email });
  return page.weekAhead.map((day) => ({
    date: day.date,
    isToday: day.isToday,
    products: day.products.map((product) => `${product.productName}: ${product.count}`),
  }));
}

describe("the Vendor page's week ahead, through the route", () => {
  it("shows the signed-in Vendor seven days from today, with its own Products due", async () => {
    const week = await weekAheadFor(demoVendors.karoo.email);

    // The seed subscribes the demo Customer today, so the first Deliveries are due tomorrow.
    expect(week).toEqual(
      Array.from({ length: 7 }, (_, offset) => ({
        date: addDays(today(), offset),
        isToday: offset === 0,
        products: offset === 1 ? ["Free-range eggs (30): 1", "Karoo lamb box: 1"] : [],
      })),
    );
  });

  it("shows another Vendor only its own Products, none of the first's", async () => {
    const week = await weekAheadFor(demoVendors.coffee.email);

    expect(week).toHaveLength(7);
    expect(week[1]!.products).toEqual(["House espresso blend (500 g): 1"]);
    expect(week.flatMap((day) => day.products)).toEqual(["House espresso blend (500 g): 1"]);
  });

  it("shows a rejected Vendor no week ahead", async () => {
    expect(await weekAheadFor(demoVendors.honey.email)).toEqual([]);
  });
});
