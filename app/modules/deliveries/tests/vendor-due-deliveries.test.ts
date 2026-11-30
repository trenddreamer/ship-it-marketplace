import { describe, expect, it } from "vitest";
import { createDueDeliveries, listVendorDueDeliveries, markHandedOver } from "../index";
import {
  addCustomer,
  addSubscription,
  addVendor,
  addVendorProduct,
  freshDatabase,
  homeAddress,
  makeAddressPreTowns,
} from "./database";

describe("a Vendor's due Deliveries", () => {
  it("shows a Delivery once it falls due, with the Product, Customer and Delivery Address", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm");
    const eggs = await addVendorProduct(database, karoo, "Free-range eggs", { priceCents: 9950 });
    const thandi = await addCustomer(database, "thandi@example.test");
    await addSubscription(database, thandi, eggs, "weekly", "2026-11-01");

    await createDueDeliveries(database, "2026-11-02");

    expect(await listVendorDueDeliveries(database, karoo)).toEqual([
      {
        id: expect.any(Number),
        dueOn: "2026-11-02",
        productName: "Free-range eggs",
        customerEmail: "thandi@example.test",
        deliveryAddress: { ...homeAddress, city: "Howick" },
        priceCents: 9950,
        price: "R\u00a099,50",
      },
    ]);
  });

  it("shows only the Vendor's own Deliveries, oldest due date first", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm");
    const coffee = await addVendor(database, "Cape Town Coffee Roasters");
    const eggs = await addVendorProduct(database, karoo, "Free-range eggs");
    const lamb = await addVendorProduct(database, karoo, "Karoo lamb box");
    const espresso = await addVendorProduct(database, coffee, "House espresso");
    const thandi = await addCustomer(database, "thandi@example.test");
    const sipho = await addCustomer(database, "sipho@example.test", {
      street: "8 Greytown Road",
      suburb: "Bruntville",
      town: "Mooi River",
      postalCode: "3300",
    });
    await addSubscription(database, thandi, lamb, "monthly", "2026-11-03");
    await addSubscription(database, sipho, eggs, "weekly", "2026-11-01");
    await addSubscription(database, thandi, espresso, "weekly", "2026-11-01");

    await createDueDeliveries(database, "2026-11-04");

    expect(await listVendorDueDeliveries(database, karoo)).toMatchObject([
      { dueOn: "2026-11-02", productName: "Free-range eggs", customerEmail: "sipho@example.test" },
      { dueOn: "2026-11-04", productName: "Karoo lamb box", customerEmail: "thandi@example.test" },
    ]);
    expect(await listVendorDueDeliveries(database, karoo)).toMatchObject([
      { deliveryAddress: { town: "Mooi River" } },
      { deliveryAddress: { town: "Howick" } },
    ]);
    expect(await listVendorDueDeliveries(database, coffee)).toMatchObject([
      { productName: "House espresso" },
    ]);
  });

  it("leaves out Deliveries already handed over", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm");
    const eggs = await addVendorProduct(database, karoo, "Free-range eggs");
    const thandi = await addCustomer(database, "thandi@example.test");
    await addSubscription(database, thandi, eggs, "weekly", "2026-11-01");
    await createDueDeliveries(database, "2026-11-09");
    const [first] = await listVendorDueDeliveries(database, karoo);

    await markHandedOver(database, karoo, first!.id, "2026-11-09");

    expect(await listVendorDueDeliveries(database, karoo)).toMatchObject([{ dueOn: "2026-11-09" }]);
  });

  it("still lists, and hands over, the Deliveries of a Customer whose address has no Town", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm");
    const eggs = await addVendorProduct(database, karoo, "Free-range eggs");
    const thandi = await addCustomer(database, "thandi@example.test");
    await addSubscription(database, thandi, eggs, "weekly", "2026-11-01");
    await makeAddressPreTowns(database, thandi, "Howick, KZN");

    await createDueDeliveries(database, "2026-11-02");
    const due = await listVendorDueDeliveries(database, karoo);

    expect(due).toMatchObject([
      {
        customerEmail: "thandi@example.test",
        deliveryAddress: { town: null, city: "Howick, KZN" },
      },
    ]);
    expect(await markHandedOver(database, karoo, due[0]!.id, "2026-11-02")).toMatchObject({
      ok: true,
    });
    expect(await listVendorDueDeliveries(database, karoo)).toEqual([]);
  });
});
