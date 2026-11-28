import { describe, expect, it } from "vitest";
import { freshDatabase } from "~/db/fresh-database";
import {
  adminPasswordIs,
  ensureFirstAdmin,
  signIn,
  signUpCustomer,
  signUpVendor,
} from "~/modules/accounts";
import { defaultAdmin, demoCustomer, demoVendorPassword, demoVendors } from "../accounts";
import {
  demoBanner,
  demoNotSetUpMessage,
  demoSetupProblem,
  demoSignInAccounts,
  signUpsOffMessage,
} from "../index";

describe("the demo Accounts the sign-in page lists", () => {
  it("are the seeded Customer and each approved Vendor, with their published passwords", () => {
    expect(demoSignInAccounts()).toEqual([
      { label: "Customer", email: "customer@ship-it.test", password: "customer-password" },
      { label: "Vendor", email: "karoo@ship-it.test", password: "vendor-password" },
      { label: "Vendor", email: "coffee@ship-it.test", password: "vendor-password" },
      { label: "Vendor", email: "spice@ship-it.test", password: "vendor-password" },
    ]);
  });

  it("never include the Admin, or a pending or rejected Vendor", () => {
    const emails = demoSignInAccounts().map((account) => account.email);

    expect(emails).not.toContain(defaultAdmin.email);
    expect(emails).not.toContain(demoVendors.bakery.email);
    expect(emails).not.toContain(demoVendors.honey.email);
    expect(JSON.stringify(demoSignInAccounts())).not.toContain(defaultAdmin.password);
  });

  it("sign in with the password listed beside them", async () => {
    const database = await freshDatabase();
    await signUpCustomer(database, demoCustomer);
    await signUpVendor(database, {
      email: demoVendors.karoo.email,
      password: demoVendorPassword,
      businessName: "Karoo Free-Range Farm",
      description: "Eggs and meat.",
    });

    for (const listed of demoSignInAccounts().slice(0, 2)) {
      const result = await signIn(database, { email: listed.email, password: listed.password });
      expect(result).toMatchObject({ ok: true, account: { email: listed.email } });
    }
  });
});

describe("the demo setup check", () => {
  it("refuses a demo whose Admin still has the default password", async () => {
    const database = await freshDatabase();
    await ensureFirstAdmin(database, defaultAdmin);

    expect(await demoSetupProblem(database, true)).toBe(
      "This demo isn't set up yet: the Admin password is still the default.",
    );
    expect(demoNotSetUpMessage).toBe(await demoSetupProblem(database, true));
  });

  it("checks the stored password, so configuring another one later doesn't fool it", async () => {
    const database = await freshDatabase();
    await ensureFirstAdmin(database, defaultAdmin);
    // The Owner sets ADMIN_PASSWORD after the database was seeded: the Admin
    // already exists, so its stored password stays the default.
    await ensureFirstAdmin(database, { ...defaultAdmin, password: "a real secret" });

    expect(await demoSetupProblem(database, true)).toBe(demoNotSetUpMessage);
  });

  it("lets a demo through once the Admin has another password", async () => {
    const database = await freshDatabase();
    await ensureFirstAdmin(database, { ...defaultAdmin, password: "a real secret" });

    expect(await demoSetupProblem(database, true)).toBeNull();
  });

  it("lets a demo through when there is no Admin at all", async () => {
    expect(await demoSetupProblem(await freshDatabase(), true)).toBeNull();
  });

  it("never refuses outside demo mode, whatever the Admin password", async () => {
    const database = await freshDatabase();
    await ensureFirstAdmin(database, defaultAdmin);

    expect(await demoSetupProblem(database, false)).toBeNull();
  });
});

describe("an Admin's stored password", () => {
  it("is checked against the hash, not taken from any Customer with the same password", async () => {
    const database = await freshDatabase();
    await signUpCustomer(database, { email: "c@ship-it.example", password: defaultAdmin.password });

    expect(await adminPasswordIs(database, defaultAdmin.password)).toBe(false);

    await ensureFirstAdmin(database, { email: "a@ship-it.example", password: "the admin's own" });
    expect(await adminPasswordIs(database, defaultAdmin.password)).toBe(false);
    expect(await adminPasswordIs(database, "the admin's own")).toBe(true);
  });
});

describe("what the demo says", () => {
  it("marks every page as a demo of shared sample data", () => {
    expect(demoBanner).toBe(
      "Demo: seeded sample data. Nothing here is real, and nothing is charged or delivered. Other visitors use it too, so things may change.",
    );
  });

  it("sends a would-be sign-up to the demo Accounts", () => {
    expect(signUpsOffMessage).toBe(
      "Sign-ups are off in this demo. Sign in with one of the demo Accounts instead.",
    );
  });
});
