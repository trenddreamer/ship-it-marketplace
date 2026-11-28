import { describe, expect, it } from "vitest";
import { freshDatabase } from "~/db/fresh-database";
import { ensureFirstAdmin, signIn, signUpCustomer, signUpVendor } from "~/modules/accounts";
import { defaultAdmin, demoCustomer, demoVendorPassword, demoVendors } from "../accounts";
import { startDemo } from "../index";

/** A database whose Admin has a password other than the default, as a set-up demo's has. */
async function setUpDemoDatabase() {
  const database = await freshDatabase();
  await ensureFirstAdmin(database, { ...defaultAdmin, password: "a real secret" });
  return database;
}

describe("demo mode off", () => {
  it("shows nothing and refuses nothing, whatever the Admin password", async () => {
    const database = await freshDatabase();
    await ensureFirstAdmin(database, defaultAdmin);

    expect(await startDemo(database, false)).toEqual({
      banner: null,
      signUpsOff: null,
      signInAccounts: null,
    });
  });
});

describe("demo mode on", () => {
  it("marks every page as a demo of sample data", async () => {
    const demo = await startDemo(await setUpDemoDatabase(), true);

    expect(demo.banner).toBe(
      "Demo: seeded sample data. Nothing here is real, and nothing is charged or delivered.",
    );
  });

  it("turns sign-ups off, sending a would-be sign-up to the demo Accounts", async () => {
    const demo = await startDemo(await setUpDemoDatabase(), true);

    expect(demo.signUpsOff).toBe(
      "Sign-ups are off in this demo. Sign in with one of the demo Accounts instead.",
    );
  });

  it("lists the seeded Customer and every seeded Vendor, with their published passwords", async () => {
    const demo = await startDemo(await setUpDemoDatabase(), true);

    expect(demo.signInAccounts).toEqual([
      { label: "Customer", email: "customer@ship-it.test", password: "customer-password" },
      { label: "Vendor", email: "karoo@ship-it.test", password: "vendor-password" },
      { label: "Vendor", email: "coffee@ship-it.test", password: "vendor-password" },
      { label: "Vendor", email: "spice@ship-it.test", password: "vendor-password" },
      { label: "Vendor, pending", email: "bakery@ship-it.test", password: "vendor-password" },
      { label: "Vendor, rejected", email: "honey@ship-it.test", password: "vendor-password" },
    ]);
  });

  it("never lists the Admin", async () => {
    const demo = await startDemo(await setUpDemoDatabase(), true);
    const listed = JSON.stringify(demo.signInAccounts);

    expect(listed).not.toContain(defaultAdmin.email);
    expect(listed).not.toContain(defaultAdmin.password);
    expect(listed).not.toMatch(/admin/i);
  });

  it("lists Accounts that sign in with the password beside them", async () => {
    const database = await setUpDemoDatabase();
    await signUpCustomer(database, demoCustomer);
    await signUpVendor(database, {
      email: demoVendors.karoo.email,
      password: demoVendorPassword,
      businessName: "Karoo Free-Range Farm",
      description: "Eggs and meat.",
    });
    const { signInAccounts } = await startDemo(database, true);

    for (const listed of signInAccounts!.slice(0, 2)) {
      const result = await signIn(database, { email: listed.email, password: listed.password });
      expect(result).toMatchObject({ ok: true, account: { email: listed.email } });
    }
  });

  it("starts when there is no Admin at all", async () => {
    await expect(startDemo(await freshDatabase(), true)).resolves.not.toBeNull();
  });
});

describe("a demo whose Admin still has the default password", () => {
  it("refuses to start, saying to set the Admin password", async () => {
    const database = await freshDatabase();
    await ensureFirstAdmin(database, defaultAdmin);

    await expect(startDemo(database, true)).rejects.toThrow(
      'DEMO_MODE is on, but the Admin password is still the default ("admin-password"). ' +
        "Set ADMIN_PASSWORD, then reset the database and seed it again (npm run db:reset), " +
        "so the Admin has another password.",
    );
  });

  it("still refuses when another password is configured after seeding", async () => {
    const database = await freshDatabase();
    await ensureFirstAdmin(database, defaultAdmin);
    // The Owner sets ADMIN_PASSWORD after the database was seeded: the Admin
    // already exists, so its stored password stays the default.
    await ensureFirstAdmin(database, { ...defaultAdmin, password: "a real secret" });

    await expect(startDemo(database, true)).rejects.toThrow("Set ADMIN_PASSWORD");
  });
});
