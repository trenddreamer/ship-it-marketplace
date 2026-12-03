import { describe, expect, it } from "vitest";
import { cancelSubscription, switchDeliverySchedule } from "~/modules/subscriptions";
import type { MarketplaceDatabase } from "~/db/database";
import {
  createDueDeliveries,
  listVendorDueDeliveries,
  listVendorWeekAhead,
  markHandedOver,
} from "../index";
import {
  addCustomer,
  addSubscription,
  addVendor,
  addVendorProduct,
  freshDatabase,
} from "./database";

/** The week ahead as day → "Product: count" lines, so a test reads like the page. */
async function weekAhead(database: MarketplaceDatabase, vendorId: number, today: string) {
  const days = await listVendorWeekAhead(database, vendorId, today);
  return Object.fromEntries(
    days.map((day) => [
      day.date,
      day.products.map((product) => `${product.productName}: ${product.count}`),
    ]),
  );
}

describe("a Vendor's week ahead", () => {
  it("counts each Product per day on weekly, every-two-weeks and monthly Delivery Schedules", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm");
    const eggs = await addVendorProduct(database, karoo, "Free-range eggs");
    const lamb = await addVendorProduct(database, karoo, "Karoo lamb box");
    const sourdough = await addVendorProduct(database, karoo, "Sourdough loaf");
    const boerewors = await addVendorProduct(database, karoo, "Beef boerewors");
    const thandi = await addCustomer(database, "thandi@example.test");
    const sipho = await addCustomer(database, "sipho@example.test");
    // Both weekly, both next due Sunday 6 December.
    await addSubscription(database, thandi, eggs, "weekly", "2026-11-28");
    await addSubscription(database, sipho, eggs, "weekly", "2026-11-28");
    // Due 25 November, then 9 December.
    await addSubscription(database, thandi, sourdough, "every-two-weeks", "2026-11-24");
    // Due 4 November, then 4 December.
    await addSubscription(database, sipho, lamb, "monthly", "2026-11-03");
    // Due 26 November, then today, then 10 December.
    await addSubscription(database, thandi, boerewors, "weekly", "2026-11-25");
    await createDueDeliveries(database, "2026-12-03");

    const week = await listVendorWeekAhead(database, karoo, "2026-12-03");

    expect(week.map((day) => [day.date, day.isToday])).toEqual([
      ["2026-12-03", true],
      ["2026-12-04", false],
      ["2026-12-05", false],
      ["2026-12-06", false],
      ["2026-12-07", false],
      ["2026-12-08", false],
      ["2026-12-09", false],
    ]);
    expect(await weekAhead(database, karoo, "2026-12-03")).toEqual({
      "2026-12-03": ["Beef boerewors: 1"],
      "2026-12-04": ["Karoo lamb box: 1"],
      "2026-12-05": [],
      "2026-12-06": ["Free-range eggs: 2"],
      "2026-12-07": [],
      "2026-12-08": [],
      "2026-12-09": ["Sourdough loaf: 1"],
    });
    expect(week[3]!.products).toEqual([
      { productId: eggs, productName: "Free-range eggs", count: 2 },
    ]);
  });

  it("lists a day's Products by name, and a weekly Subscription on every day it falls due", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm");
    const eggs = await addVendorProduct(database, karoo, "Free-range eggs");
    const boerewors = await addVendorProduct(database, karoo, "Beef boerewors");
    const thandi = await addCustomer(database, "thandi@example.test");
    await addSubscription(database, thandi, eggs, "weekly", "2026-11-30");
    await addSubscription(database, thandi, boerewors, "weekly", "2026-11-30");

    // Nothing has been made yet: today is the first due date.
    expect(await weekAhead(database, karoo, "2026-12-01")).toMatchObject({
      "2026-12-01": ["Beef boerewors: 1", "Free-range eggs: 1"],
      "2026-12-07": [],
    });
    expect(await weekAhead(database, karoo, "2026-12-02")).toMatchObject({
      "2026-12-08": ["Beef boerewors: 1", "Free-range eggs: 1"],
    });
  });

  it("keeps a month-end monthly Delivery on the month's last day", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm");
    const lamb = await addVendorProduct(database, karoo, "Karoo lamb box");
    const thandi = await addCustomer(database, "thandi@example.test");
    // First due 31 January, then 28 February, then 31 March.
    await addSubscription(database, thandi, lamb, "monthly", "2026-01-30");
    await createDueDeliveries(database, "2026-01-31");

    // The daily job hasn't run since January: its next due date is still 28 February.
    expect(await weekAhead(database, karoo, "2026-03-27")).toEqual({
      "2026-03-27": [],
      "2026-03-28": [],
      "2026-03-29": [],
      "2026-03-30": [],
      "2026-03-31": ["Karoo lamb box: 1"],
      "2026-04-01": [],
      "2026-04-02": [],
    });
  });

  it("counts a Delivery due today once, whether the daily job has made it or not, and handed over or not", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm");
    const eggs = await addVendorProduct(database, karoo, "Free-range eggs");
    const thandi = await addCustomer(database, "thandi@example.test");
    await addSubscription(database, thandi, eggs, "weekly", "2026-12-02");

    expect((await weekAhead(database, karoo, "2026-12-03"))["2026-12-03"]).toEqual([
      "Free-range eggs: 1",
    ]);
    await createDueDeliveries(database, "2026-12-03");
    expect((await weekAhead(database, karoo, "2026-12-03"))["2026-12-03"]).toEqual([
      "Free-range eggs: 1",
    ]);
    const [due] = await listVendorDueDeliveries(database, karoo);
    await markHandedOver(database, karoo, due!.id, "2026-12-03");
    expect((await weekAhead(database, karoo, "2026-12-03"))["2026-12-03"]).toEqual([
      "Free-range eggs: 1",
    ]);
  });

  it("counts every Delivery the daily job has made for today, one per Subscription", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm");
    const eggs = await addVendorProduct(database, karoo, "Free-range eggs");
    const lamb = await addVendorProduct(database, karoo, "Karoo lamb box");
    const thandi = await addCustomer(database, "thandi@example.test");
    const sipho = await addCustomer(database, "sipho@example.test");
    await addSubscription(database, thandi, eggs, "weekly", "2026-12-02");
    await addSubscription(database, sipho, eggs, "weekly", "2026-12-02");
    await addSubscription(database, thandi, lamb, "monthly", "2026-12-02");
    await createDueDeliveries(database, "2026-12-03");

    expect((await weekAhead(database, karoo, "2026-12-03"))["2026-12-03"]).toEqual([
      "Free-range eggs: 2",
      "Karoo lamb box: 1",
    ]);
  });

  it("leaves out Deliveries overdue from before today", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm");
    const eggs = await addVendorProduct(database, karoo, "Free-range eggs");
    const thandi = await addCustomer(database, "thandi@example.test");
    // Due 21 November (made, not handed over), then 28 November, 5 December…
    await addSubscription(database, thandi, eggs, "weekly", "2026-11-20");
    await createDueDeliveries(database, "2026-11-21");

    expect(await weekAhead(database, karoo, "2026-12-03")).toMatchObject({
      "2026-12-03": [],
      "2026-12-04": [],
      "2026-12-05": ["Free-range eggs: 1"],
      "2026-12-06": [],
    });
  });

  it("stops counting a cancelled Subscription after the day it was cancelled, but keeps today's Delivery", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm");
    const eggs = await addVendorProduct(database, karoo, "Free-range eggs");
    const thandi = await addCustomer(database, "thandi@example.test");
    const sipho = await addCustomer(database, "sipho@example.test");
    // Due today, 3 December.
    const thandis = await addSubscription(database, thandi, eggs, "weekly", "2026-11-25");
    // Due Sunday 6 December.
    const siphos = await addSubscription(database, sipho, eggs, "weekly", "2026-11-28");
    await createDueDeliveries(database, "2026-12-03");

    await cancelSubscription(database, thandi, thandis, "2026-12-03");
    await cancelSubscription(database, sipho, siphos, "2026-12-03");

    expect(await weekAhead(database, karoo, "2026-12-03")).toMatchObject({
      "2026-12-03": ["Free-range eggs: 1"],
      "2026-12-06": [],
    });
    expect(await weekAhead(database, karoo, "2026-12-04")).toMatchObject({
      "2026-12-04": [],
      "2026-12-10": [],
    });
  });

  it("counts a switched Subscription on its new Delivery Schedule's dates", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm");
    const eggs = await addVendorProduct(database, karoo, "Free-range eggs");
    const thandi = await addCustomer(database, "thandi@example.test");
    // Weekly, due Sunday 6 December.
    const subscription = await addSubscription(database, thandi, eggs, "weekly", "2026-11-28");
    await createDueDeliveries(database, "2026-12-03");

    const switched = await switchDeliverySchedule(
      database,
      thandi,
      { subscriptionId: subscription, deliverySchedule: "every-two-weeks" },
      "2026-12-03",
    );

    expect(switched).toMatchObject({ ok: true });
    expect(await weekAhead(database, karoo, "2026-12-03")).toEqual({
      "2026-12-03": [],
      "2026-12-04": ["Free-range eggs: 1"],
      "2026-12-05": [],
      "2026-12-06": [],
      "2026-12-07": [],
      "2026-12-08": [],
      "2026-12-09": [],
    });
  });

  it("counts only the Vendor's own Products", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm");
    const coffee = await addVendor(database, "Cape Town Coffee Roasters");
    const eggs = await addVendorProduct(database, karoo, "Free-range eggs");
    const espresso = await addVendorProduct(database, coffee, "House espresso");
    const thandi = await addCustomer(database, "thandi@example.test");
    await addSubscription(database, thandi, eggs, "weekly", "2026-12-02");
    await addSubscription(database, thandi, espresso, "weekly", "2026-12-02");
    await createDueDeliveries(database, "2026-12-03");

    expect(await weekAhead(database, karoo, "2026-12-03")).toMatchObject({
      "2026-12-03": ["Free-range eggs: 1"],
    });
    expect(await weekAhead(database, coffee, "2026-12-03")).toMatchObject({
      "2026-12-03": ["House espresso: 1"],
    });
  });
});
